package vn.verda.api;

import com.google.gson.JsonObject;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import vn.verda.core.ApiException;
import vn.verda.core.Row;
import vn.verda.core.Sql;
import vn.verda.core.Support;

final class Views {
  private Views() {}
  static final String OPEN = "(j.status='published' AND (j.deadline IS NULL OR j.deadline >= ?))";
  static final String JOB_SELECT =
      "SELECT j.*, c.name AS company_name, (c.status='verified') AS company_verified,"
          + " COALESCE(ci.name,'') AS industry_name, COALESCE(cl.name,'') AS location_name,"
          + " EXISTS(SELECT 1 FROM saved_jobs sj WHERE sj.job_id=j.id AND sj.candidate_id=?) AS is_saved,"
          + " EXISTS(SELECT 1 FROM applications a JOIN cvs cv ON cv.id=a.cv_id WHERE a.job_id=j.id AND cv.candidate_id=?) AS has_applied"
          + " FROM jobs j JOIN companies c ON c.id=j.company_id"
          + " LEFT JOIN categories ci ON ci.id=j.industry_id LEFT JOIN categories cl ON cl.id=j.location_id ";

  static long uid(Row user) {
    return user == null ? 0 : user.id();
  }
  static List<Row> withSkills(Sql db, List<Row> jobs) {
    if (jobs.isEmpty()) return jobs;
    Object[] ids = jobs.stream().map(Row::id).toArray();
    Map<Long, List<String>> byJob = new LinkedHashMap<>();
    for (Row r : db.list(
        "SELECT js.job_id, s.name FROM job_skills js JOIN skills s ON s.id=js.skill_id WHERE js.job_id IN ("
            + Sql.marks(ids.length) + ") ORDER BY s.id", ids))
      byJob.computeIfAbsent(r.lng("jobId"), k -> new ArrayList<>()).add(r.str("name"));
    for (Row j : jobs) j.put("skills", byJob.getOrDefault(j.id(), List.of()));
    return jobs;
  }
  static Row jobCard(Sql db, long jobId, Row user) {
    Row j = db.one(JOB_SELECT + "WHERE j.id=?", uid(user), uid(user), jobId);
    if (j == null) throw new ApiException("NOT_FOUND", "Tin tuyển dụng không tồn tại.");
    return withSkills(db, List.of(j)).get(0);
  }
  static Row publicUser(Sql db, Row u) {
    Row c = db.one(
        "SELECT c.id, c.name, c.status FROM companies c JOIN company_members m ON m.company_id=c.id WHERE m.user_id=?",
        u.id());
    Row out = new Row();
    out.put("id", u.id());
    out.put("fullName", u.str("fullName"));
    out.put("email", u.str("email"));
    out.put("role", u.str("role"));
    out.put("status", u.str("status"));
    if (c != null) {
      out.put("companyId", c.id());
      out.put("companyName", c.str("name"));
      out.put("companyStatus", c.str("status"));
    }
    out.put("createdAt", u.get("createdAt"));
    return out;
  }
  static final String APP_SELECT =
      "SELECT a.*, j.title AS job_title, co.name AS company_name, u.full_name AS cand_name, u.email AS cand_email, cv.title AS cv_title"
          + " FROM applications a JOIN jobs j ON j.id=a.job_id JOIN companies co ON co.id=j.company_id"
          + " JOIN cvs cv ON cv.id=a.cv_id JOIN users u ON u.id=cv.candidate_id ";
  static List<Row> applicationViews(Sql db, List<Row> apps) {
    if (apps.isEmpty()) return apps;
    Object[] ids = apps.stream().map(Row::id).toArray();
    Map<Long, List<Row>> iv = new LinkedHashMap<>();
    for (Row r : db.list(
        "SELECT * FROM interviews WHERE application_id IN (" + Sql.marks(ids.length) + ") ORDER BY scheduled_at, id",
        ids))
      iv.computeIfAbsent(r.lng("applicationId"), k -> new ArrayList<>()).add(r);
    Instant now = Instant.now();
    for (Row a : apps) {
      Object snap = a.get("cvSnapshot");
      String sn = null, se = null;
      if (snap instanceof com.google.gson.JsonObject o) {
        sn = o.has("fullName") && !o.get("fullName").isJsonNull() ? o.get("fullName").getAsString() : null;
        se = o.has("email") && !o.get("email").isJsonNull() ? o.get("email").getAsString() : null;
      }
      a.put("candidateName", sn != null ? sn : a.remove("candName"));
      a.remove("candName");
      a.put("candidateEmail", se != null ? se : a.remove("candEmail"));
      a.remove("candEmail");
      List<Row> list = iv.getOrDefault(a.id(), List.of());
      a.put("interviews", list);
      Row next = null;
      if (!Support.FINAL.contains(a.str("status"))) {
        for (Row r : list) {
          if ("scheduled".equals(r.str("status")) && Instant.parse(r.str("scheduledAt")).isAfter(now)) {
            next = r;
            break;
          }
        }
      }
      if (next != null) a.put("nextInterview", next);
    }
    return apps;
  }
  static Row applicationView(Sql db, long id) {
    List<Row> l = applicationViews(db, db.list(APP_SELECT + "WHERE a.id=?", id));
    if (l.isEmpty()) throw new ApiException("NOT_FOUND", "Đơn không tồn tại.");
    return l.get(0);
  }
  static Row page(List<Row> allItems, long total, int page, int size) {
    Row r = new Row();
    r.put("items", allItems);
    r.put("total", total);
    r.put("page", (long) page);
    r.put("size", (long) size);
    return r;
  }
  static int pageSize(String s) {
    try {
      return (int) Math.min(50, Math.max(1, Math.floor(Double.parseDouble(s))));
    } catch (Exception e) {
      return 8;
    }
  }
  static int pageNo(String s, long total, int size) {
    int pages = (int) Math.max(1, Math.ceil(total / (double) size));
    int p;
    try {
      p = (int) Math.floor(Double.parseDouble(s));
    } catch (Exception e) {
      p = 1;
    }
    return Math.min(pages, Math.max(1, p));
  }
  static ApiException notFound(String what) {
    return new ApiException("NOT_FOUND", what + " không tồn tại.");
  }
  static void require(boolean ok, String code, String msg) {
    if (!ok) throw new ApiException(code, msg);
  }
  static void requireField(boolean ok, String msg, String field, String fieldMsg) {
    if (!ok) throw ApiException.validation(msg, field, fieldMsg);
  }
  static boolean isLong(double d) {
    return !Double.isNaN(d) && d == Math.rint(d) && Math.abs(d) < 9e15;
  }
  static Row row(Object... kv) {
    Row r = new Row();
    for (int i = 0; i < kv.length; i += 2) r.put((String) kv[i], kv[i + 1]);
    return r;
  }
  static JsonObject obj() {
    return new JsonObject();
  }
  static String today() {
    return Support.today().toString();
  }
}