package vn.verda.api;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import vn.verda.core.ApiException;
import vn.verda.core.Ctx;
import vn.verda.core.Router;
import vn.verda.core.Row;
import vn.verda.core.Sql;
import vn.verda.core.Support;

public final class EmployerApi {
  private EmployerApi() {}
  private static final List<String> TYPES = List.of("full_time", "part_time", "remote", "freelance", "internship");
  private static final List<String> LEVELS = List.of("intern", "fresher", "junior", "middle", "senior", "manager");
  private static final List<String> STATUSES = List.of("submitted", "screening", "interview", "offer", "hired", "rejected", "withdrawn");
  public static void register(Router r) {
    r.add("GET", "/employer/jobs", (c, id) -> {
      Row co = c.employerCompany();
      return c.db.list("SELECT j.*, (SELECT COUNT(*) FROM applications a WHERE a.job_id=j.id) AS application_count FROM jobs j WHERE j.company_id=? ORDER BY j.created_at DESC, j.id DESC", co.id());
    });
    r.add("GET", "/employer/applications", (c, id) -> {
      Row co = c.employerCompany();
      StringBuilder w = new StringBuilder("WHERE j.company_id=?");
      List<Object> p = new ArrayList<>();
      p.add(co.id());
      if (!c.q("jobId").isEmpty()) { w.append(" AND a.job_id=?"); p.add((long) Double.parseDouble(c.q("jobId"))); }
      if (!c.q("status").isEmpty()) { w.append(" AND a.status=?"); p.add(c.q("status")); }
      if (!c.q("minScore").isEmpty() && Double.parseDouble(c.q("minScore")) != 0) { w.append(" AND a.match_score >= ?"); p.add(Double.parseDouble(c.q("minScore"))); }
      if (!c.q("q").isEmpty()) {
        w.append(" AND u.full_name LIKE ?");
        p.add("%" + c.q("q").replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%");
      }
      return Views.applicationViews(c.db, c.db.list(Views.APP_SELECT + w + " ORDER BY a.applied_at DESC, a.id DESC", p.toArray()));
    });
    r.add("GET", "/employer/stats", EmployerApi::stats);
    r.add("POST", "/employer/jobs", EmployerApi::createJob);
  }
  private static Object stats(Ctx c, long x) {
    Row co = c.employerCompany();
    Sql db = c.db;
    Row out = new Row();
    out.put("companyStatus", co.str("status"));
    out.put("openJobs", db.count("SELECT COUNT(*) FROM jobs j WHERE j.company_id=? AND " + Views.OPEN, co.id(), Views.today()));
    out.put("pendingJobs", db.count("SELECT COUNT(*) FROM jobs WHERE company_id=? AND status='pending'", co.id()));
    out.put("newApplications7d", db.count("SELECT COUNT(*) FROM applications a JOIN jobs j ON j.id=a.job_id WHERE j.company_id=? AND a.applied_at >= ?", co.id(), Sql.nowUtc().minusDays(7)));
    out.put("totalApplications", db.count("SELECT COUNT(*) FROM applications a JOIN jobs j ON j.id=a.job_id WHERE j.company_id=?", co.id()));
    Map<String, Long> pipeline = new LinkedHashMap<>();
    for (String s : STATUSES) pipeline.put(s, 0L);
    for (Row r : db.list("SELECT a.status, COUNT(*) AS n FROM applications a JOIN jobs j ON j.id=a.job_id WHERE j.company_id=? GROUP BY a.status", co.id()))
      pipeline.put(r.str("status"), r.lng("n"));
    out.put("pipeline", pipeline);
    List<Row> apps = Views.applicationViews(db, db.list(Views.APP_SELECT + "WHERE j.company_id=?", co.id()));
    List<Row> upcoming = new ArrayList<>(apps.stream()
        .filter(a -> !Support.FINAL.contains(a.str("status")) && a.get("nextInterview") != null)
        .toList());
    upcoming.sort((a, b) -> ((Row) a.get("nextInterview")).str("scheduledAt").compareTo(((Row) b.get("nextInterview")).str("scheduledAt")));
    out.put("upcomingInterviews", upcoming);
    return out;
  }
  private static Object createJob(Ctx c, long x) {
    Row company = c.employerCompany();
    Sql db = c.db;
    Views.require("verified".equals(company.str("status")), "FORBIDDEN", "Công ty phải được xác minh trước khi đăng tin.");
    String title = c.body.str("title"), description = c.body.str("description");
    String requirements = c.body.str("requirements"), benefits = c.body.str("benefits");
    String deadline = c.body.str("deadline");
    double headcount = c.body.num("headcount");
    double industry = c.body.num("industryId"), location = c.body.num("locationId");
    boolean negotiable = c.body.truthy("isNegotiable");
    Double min = negotiable ? null : c.body.numOrNull("salaryMin");
    Double max = negotiable ? null : c.body.numOrNull("salaryMax");
    List<Long> skillIds = c.body.ids("skillIds");
    String jobType = c.body.str("jobType"), jobLevel = c.body.str("jobLevel");
    Views.require(!title.isEmpty() && title.length() <= 200
        && java.util.stream.Stream.of(description, requirements, benefits).allMatch(v -> !v.isEmpty() && v.length() <= 6000),
        "VALIDATION", "Nhập đủ tiêu đề, mô tả, yêu cầu và quyền lợi.");
    Views.require(Views.isLong(industry) && Views.isLong(location)
        && db.count("SELECT COUNT(*) FROM categories WHERE id=? AND type='industry'", (long) industry) == 1
        && db.count("SELECT COUNT(*) FROM categories WHERE id=? AND type='location'", (long) location) == 1
        && TYPES.contains(jobType) && LEVELS.contains(jobLevel),
        "VALIDATION", "Chọn đủ danh mục, địa điểm, loại hình và cấp bậc.");
    Views.requireField(Views.isLong(headcount) && headcount >= 1 && headcount <= 10000, "Số lượng cần từ 1 đến 10.000.", "headcount", "Nhập số lượng từ 1 đến 10.000.");
    boolean okDeadline = false;
    try {
      okDeadline = deadline.matches("\\d{4}-\\d{2}-\\d{2}") && LocalDate.parse(deadline).toString().equals(deadline)
          && deadline.compareTo(Views.today()) >= 0;
    } catch (Exception ignored) { /* invalid date */ }
    Views.requireField(okDeadline, "Hạn ứng tuyển không hợp lệ.", "deadline", "Chọn ngày hợp lệ từ hôm nay.");
    boolean salaryOk = validSalary(min) && validSalary(max) && (min == null || max == null || max >= min)
        && (negotiable || (min != null && max != null)); // ERD: salary required unless negotiable
    Views.requireField(salaryOk, "Lương tối đa không được nhỏ hơn lương tối thiểu.", "salaryMax", "Kiểm tra mức lương tối đa.");
    boolean skillsOk = skillIds.isEmpty()
        || db.count("SELECT COUNT(*) FROM skills WHERE id IN (" + Sql.marks(skillIds.size()) + ")", skillIds.toArray()) == skillIds.size();
    Views.require(skillsOk, "VALIDATION", "Kỹ năng không hợp lệ.");
    var now = Sql.nowUtc();
    long uid = c.user().id();
    long id = db.insert(
        "INSERT INTO jobs(company_id,industry_id,location_id,title,description,requirements,benefits,job_type,job_level,headcount,salary_min,salary_max,is_negotiable,deadline,status,view_count,created_at,updated_at,created_by,updated_by)"
            + " VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'pending',0,?,?,?,?)",
        company.id(), (long) industry, (long) location, title, description, requirements, benefits, jobType, jobLevel,
        (long) headcount, min == null ? null : min.longValue(), max == null ? null : max.longValue(), negotiable ? 1 : 0,
        deadline, now, now, uid, uid);
    for (Long s : skillIds) db.exec("INSERT INTO job_skills(job_id,skill_id) VALUES(?,?)", id, s);
    Support.audit(c, "POST_JOB", "job", id, null);
    return db.one("SELECT j.*, 0 AS application_count FROM jobs j WHERE j.id=?", id);
  }
  private static boolean validSalary(Double v) {
    return v == null || (Views.isLong(v) && v >= 0 && v <= 2147483647);
  }
}
