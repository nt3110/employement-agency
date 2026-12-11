package vn.verda.api;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import vn.verda.core.ApiException;
import vn.verda.core.Ctx;
import vn.verda.core.Router;
import vn.verda.core.Row;
import vn.verda.core.Sql;
import vn.verda.core.Support;

/** UC10-12 (candidate) and UC15-17 (employer) on applications and interviews. */
public final class ApplicationApi {
  private ApplicationApi() {}

  public static void register(Router r) {
    r.add("GET", "/applications/mine", (c, id) -> {
      Row cand = c.requireRole("candidate");
      return Views.applicationViews(c.db,
          c.db.list(Views.APP_SELECT + "WHERE cv.candidate_id=? ORDER BY a.applied_at DESC, a.id DESC", cand.id()));
    });
    r.add("POST", "/applications", ApplicationApi::apply);
    r.add("POST", "/applications/:id/withdraw", ApplicationApi::withdraw);
    r.add("PATCH", "/applications/:id", ApplicationApi::update);
    r.add("POST", "/applications/:id/interviews", ApplicationApi::schedule);
  }

  private static Object apply(Ctx c, long x) {
    Row cand = c.requireRole("candidate");
    Sql db = c.db;
    double jid = c.body.num("jobId"), cid = c.body.num("cvId");
    Views.require(Views.isLong(jid) && Views.isLong(cid), "VALIDATION", "Thiếu tin hoặc CV.");
    // Serialize applications for this job through the servlet's transaction.
    // The duplicate check below runs at READ COMMITTED after this lock is acquired.
    Row job = db.one("SELECT * FROM jobs WHERE id=? FOR UPDATE", (long) jid);
    if (job == null) throw Views.notFound("Tin tuyển dụng");
    if (!"published".equals(job.str("status")))
      throw new ApiException("NOT_FOUND", "Tin không tồn tại hoặc chưa được duyệt.");
    Row cv = CvApi.owned(c, (long) cid);
    String letter = c.body.str("coverLetter");
    Views.require(JobApi.isOpen(job), "CLOSED", "Tin tuyển dụng đã hết hạn.");
    Views.requireField(letter.length() >= 20 && letter.length() <= 5000, "Thư giới thiệu cần từ 20 đến 5.000 ký tự.", "coverLetter", "Nhập từ 20 đến 5.000 ký tự.");
    Views.require(db.count("SELECT COUNT(*) FROM applications a JOIN cvs v ON v.id=a.cv_id WHERE a.job_id=? AND v.candidate_id=?", job.id(), cand.id()) == 0,
        "DUPLICATE", "Bạn đã ứng tuyển tin này.");

    List<String> skillNames = db.list("SELECT s.name FROM cv_skills cs JOIN skills s ON s.id=cs.skill_id WHERE cs.cv_id=? ORDER BY s.id", cv.id()).stream().map(r -> r.str("name")).toList();
    JsonObject snap = new JsonObject();
    snap.addProperty("fullName", cand.str("fullName"));
    snap.addProperty("email", cand.str("email"));
    snap.addProperty("phone", cand.str("phone"));
    snap.addProperty("title", cv.str("title"));
    snap.addProperty("summary", cv.str("summary"));
    snap.addProperty("templateCode", cv.str("templateCode"));
    JsonArray arr = new JsonArray();
    skillNames.forEach(arr::add);
    snap.add("skills", arr);

    long jobSkills = db.count("SELECT COUNT(*) FROM job_skills WHERE job_id=?", job.id());
    long shared = db.count("SELECT COUNT(*) FROM job_skills js JOIN cv_skills cs ON cs.skill_id=js.skill_id AND cs.cv_id=? WHERE js.job_id=?", cv.id(), job.id());
    double score = jobSkills == 0 ? 0 : Math.round(shared * 10000.0 / jobSkills) / 100.0;

    var now = Sql.nowUtc();
    long id = db.insert(
        "INSERT INTO applications(job_id,cv_id,cover_letter,cv_snapshot,status,match_score,applied_at,updated_at,updated_by) VALUES(?,?,?,?, 'submitted',?,?,?,?)",
        job.id(), cv.id(), letter, snap, score, now, now, cand.id());
    Support.notify(db, job.lng("createdBy"), "Hồ sơ ứng tuyển mới", "Có ứng viên mới cho tin " + job.str("title") + ".", "employer/applications.html");
    return Views.applicationView(db, id);
  }

  private static Object withdraw(Ctx c, long id) {
    Row cand = c.requireRole("candidate");
    Row app = c.db.one("SELECT a.*, v.candidate_id FROM applications a JOIN cvs v ON v.id=a.cv_id WHERE a.id=? FOR UPDATE OF a", id);
    if (app == null) throw Views.notFound("Đơn");
    Views.require(app.lng("candidateId") == cand.id(), "FORBIDDEN", "Bạn không sở hữu đơn này.");
    Views.require(Support.canWithdraw(app.str("status")), "CONFLICT", "Không thể rút đơn ở trạng thái hiện tại.");
    var now = Sql.nowUtc();
    c.db.exec("UPDATE applications SET status='withdrawn', updated_at=?, updated_by=? WHERE id=?", now, cand.id(), id);
    cancelUpcomingInterviews(c.db, id, now, cand.id());
    Row job = c.db.one("SELECT * FROM jobs WHERE id=?", app.lng("jobId"));
    Support.notify(c.db, job.lng("createdBy"), "Ứng viên đã rút đơn", job.str("title"), "employer/applications.html");
    return Views.applicationView(c.db, id);
  }

  private static void cancelUpcomingInterviews(Sql db, long id, java.time.LocalDateTime now, long actorId) {
    db.exec("UPDATE interviews SET status='cancelled', updated_at=?, updated_by=? WHERE application_id=? AND status='scheduled' AND scheduled_at>?",
        now, actorId, id, now);
  }

  /** Lock the application so status changes and interview scheduling are serialized. */
  private static Row[] employerApplication(Ctx c, long id) {
    Row company = c.employerCompany();
    Row app = c.db.one("SELECT * FROM applications WHERE id=? FOR UPDATE", id);
    if (app == null) throw Views.notFound("Đơn");
    Row job = c.db.one("SELECT * FROM jobs WHERE id=?", app.lng("jobId"));
    Views.require(job.lng("companyId") == company.id(), "FORBIDDEN", "Đơn không thuộc công ty của bạn.");
    return new Row[] {app, job};
  }

  private static Object update(Ctx c, long id) {
    Row[] aj = employerApplication(c, id);
    Row app = aj[0], job = aj[1];
    boolean changesStatus = c.body.has("status");
    boolean changesRating = c.body.has("hrRating");
    String status = c.body.str("status");
    double rating = c.body.num("hrRating");
    if (changesStatus)
      Views.require(Support.nextStatuses(app.str("status")).contains(status), "VALIDATION", "Không thể chuyển sang trạng thái này.");
    if (changesRating)
      Views.require(Views.isLong(rating) && rating >= 1 && rating <= 5, "VALIDATION", "Điểm đánh giá từ 1 đến 5.");
    if (changesStatus) {
      c.db.exec("UPDATE applications SET status=? WHERE id=?", status, id);
      if ("rejected".equals(status)) cancelUpcomingInterviews(c.db, id, Sql.nowUtc(), c.user().id());
      Support.notify(c.db, c.db.one("SELECT v.candidate_id AS u FROM cvs v WHERE v.id=?", app.lng("cvId")).lng("u"),
          "Đơn đã được cập nhật", job.str("title"), "candidate/applications.html");
    }
    if (changesRating) c.db.exec("UPDATE applications SET hr_rating=? WHERE id=?", (long) rating, id);
    if (changesStatus || changesRating) Support.touch(c.db, "applications", "id", id, c.user().id());
    return Views.applicationView(c.db, id);
  }

  private static Object schedule(Ctx c, long id) {
    Row[] aj = employerApplication(c, id);
    Row app = aj[0], job = aj[1];
    String mode = c.body.str("mode");
    String address = c.body.str("locationOrLink");
    String note = c.body.str("note");
    Instant when = null;
    try {
      String s = c.body.str("scheduledAt");
      when = s.matches(".*(Z|[+-]\\d\\d:?\\d\\d)$") ? java.time.OffsetDateTime.parse(s).toInstant() : java.time.LocalDateTime.parse(s).toInstant(java.time.ZoneOffset.UTC);
    } catch (Exception ignored) { /* reported below */ }

    Views.require(Support.canWithdraw(app.str("status")), "VALIDATION", "Không thể đặt lịch ở trạng thái hiện tại.");
    Views.requireField(mode.equals("online") || mode.equals("onsite"), "Chọn hình thức phỏng vấn.", "mode", "Chọn hình thức phỏng vấn.");
    Views.requireField(when != null && when.isAfter(Instant.now()), "Chọn thời gian phỏng vấn trong tương lai.", "scheduledAt", "Chọn thời gian trong tương lai.");
    Views.requireField(!address.isEmpty() && address.length() <= 500 && note.length() <= 500, "Nhập địa chỉ/link và ghi chú tối đa 500 ký tự.", "locationOrLink", "Nhập địa chỉ hoặc đường dẫn tối đa 500 ký tự.");
    if (mode.equals("online")) {
      String lower = address.toLowerCase();
      boolean ok = false;
      try {
        ok = (lower.startsWith("http://") || lower.startsWith("https://")) && java.net.URI.create(address).getHost() != null;
      } catch (Exception ignored) { /* invalid URL */ }
      Views.requireField(ok, "Link phỏng vấn phải bắt đầu bằng https:// hoặc http://.", "locationOrLink", "Dùng link http:// hoặc https://.");
    }

    var now = Sql.nowUtc();
    long uid = c.user().id();
    long iid = c.db.insert(
        "INSERT INTO interviews(application_id,scheduled_at,mode,location_or_link,note,created_at,updated_at,created_by,updated_by) VALUES(?,?,?,?,?,?,?,?,?)",
        id, when, mode, address, note.isEmpty() ? null : note, now, now, uid, uid);
    if (Support.nextStatuses(app.str("status")).contains("interview")) {
      c.db.exec("UPDATE applications SET status='interview', updated_at=?, updated_by=? WHERE id=?", now, uid, id);
    }
    Support.notify(c.db, c.db.one("SELECT candidate_id AS u FROM cvs WHERE id=?", app.lng("cvId")).lng("u"),
        "Lịch phỏng vấn mới", job.str("title"), "candidate/applications.html");
    Support.audit(c, "SCHEDULE_INTERVIEW", "interview", iid, "{\"application_id\":" + id + "}");
    return c.db.one("SELECT * FROM interviews WHERE id=?", iid);
  }
}
