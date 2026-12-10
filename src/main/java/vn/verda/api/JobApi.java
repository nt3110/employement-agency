package vn.verda.api;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import vn.verda.core.ApiException;
import vn.verda.core.Ctx;
import vn.verda.core.Router;
import vn.verda.core.Row;
import vn.verda.core.Sql;
import vn.verda.core.Support;

public final class JobApi {
  private JobApi() {}
  public static void register(Router r) {
    r.add("GET", "/categories", (c, id) -> {
      String type = c.q("type");
      return type.isEmpty()
          ? c.db.list("SELECT id,type,name FROM categories ORDER BY id")
          : c.db.list("SELECT id,type,name FROM categories WHERE type=? ORDER BY id", type);
    });
    r.add("GET", "/skills", (c, id) -> c.db.list("SELECT id,name FROM skills ORDER BY id"));
    r.add("GET", "/jobs", JobApi::search);
    r.add("GET", "/jobs/:id", JobApi::detail);
    r.add("GET", "/jobs/:id/similar", JobApi::similar);
    r.add("GET", "/saved-jobs", JobApi::savedList);
    r.add("POST", "/saved-jobs/:id", JobApi::save);
    r.add("DELETE", "/saved-jobs/:id", JobApi::unsave);
  }
  static Row visibleJob(Sql db, long id) {
    Row j = db.one("SELECT * FROM jobs WHERE id=?", id);
    if (j == null) throw Views.notFound("Tin tuyển dụng");
    if (!"published".equals(j.str("status")))
      throw new ApiException("NOT_FOUND", "Tin không tồn tại hoặc chưa được duyệt.");
    return j;
  }
  static boolean isOpen(Row j) {
    String d = j.str("deadline");
    return "published".equals(j.str("status")) && (d == null || d.compareTo(Views.today()) >= 0);
  }
  private static Object search(Ctx c, long x) {
    Sql db = c.db;
    Row user = c.user();
    StringBuilder where = new StringBuilder("WHERE " + Views.OPEN);
    List<Object> p = new ArrayList<>();
    p.add(Views.uid(user));
    p.add(Views.uid(user));
    p.add(Views.today());
    String kw = c.q("keyword");
    if (!kw.isEmpty()) {
      where.append(" AND (j.title LIKE ? OR c.name LIKE ? OR EXISTS(SELECT 1 FROM job_skills js JOIN skills s ON s.id=js.skill_id WHERE js.job_id=j.id AND s.name LIKE ?))");
      String like = "%" + kw.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
      p.add(like); p.add(like); p.add(like);
    }
    if (!c.q("industryId").isEmpty() && num(c.q("industryId")) != 0) { where.append(" AND j.industry_id=?"); p.add((long) num(c.q("industryId"))); }
    if (!c.q("locationId").isEmpty() && num(c.q("locationId")) != 0) { where.append(" AND j.location_id=?"); p.add((long) num(c.q("locationId"))); }
    for (String[] f : new String[][] {{"jobType", "j.job_type"}, {"jobLevel", "j.job_level"}}) {
      String[] vals = java.util.Arrays.stream(c.q(f[0]).split(",")).map(String::trim).filter(s -> !s.isEmpty()).toArray(String[]::new);
      if (vals.length > 0) {
        where.append(" AND ").append(f[1]).append(" IN (").append(Sql.marks(vals.length)).append(")");
        p.addAll(java.util.Arrays.asList(vals));
      }
    }
    if (!c.q("salaryMin").isEmpty() && num(c.q("salaryMin")) != 0) { where.append(" AND j.salary_max >= ?"); p.add((long) num(c.q("salaryMin"))); }
    String order = switch (c.q("sort")) {
      case "salary" -> " ORDER BY COALESCE(j.salary_max,0) DESC, j.published_at DESC, j.id DESC";
      case "views" -> " ORDER BY j.view_count DESC, j.published_at DESC, j.id DESC";
      default -> " ORDER BY j.published_at DESC, j.id DESC";
    };
    String from = " FROM jobs j JOIN companies c ON c.id=j.company_id ";
    long total = db.count("SELECT COUNT(*)" + from + where, p.subList(2, p.size()).toArray());
    int size = Views.pageSize(c.q("size"));
    int page = Views.pageNo(c.q("page"), total, size);
    p.add(size);
    p.add((page - 1) * size);
    List<Row> rows = db.list(Views.JOB_SELECT + where + order + " LIMIT ? OFFSET ?", p.toArray());
    return Views.page(Views.withSkills(db, rows), total, page, size);
  }
  private static double num(String s) {
    try { return Double.parseDouble(s); } catch (Exception e) { return 0; }
  }
  private static Object detail(Ctx c, long id) {
    Row j = visibleJob(c.db, id);
    c.db.exec("UPDATE jobs SET view_count=view_count+1 WHERE id=?", id); // counter only, not an edit
    Row card = Views.jobCard(c.db, id, c.user());
    card.put("isOpen", isOpen(j));
    return card;
  }
  private static Object similar(Ctx c, long id) {
    Row j = visibleJob(c.db, id);
    Row u = c.user();
    List<Row> rows = c.db.list(
        Views.JOB_SELECT + "WHERE j.id<>? AND " + Views.OPEN
            + " ORDER BY (j.industry_id <=> ?) DESC, j.published_at DESC, j.id DESC LIMIT 3",
        Views.uid(u), Views.uid(u), id, Views.today(), j.lng("industryId"));
    rows.forEach(r -> r.put("isOpen", isOpen(r)));
    return Views.withSkills(c.db, rows);
  }
  private static Object savedList(Ctx c, long x) {
    Row cand = c.requireRole("candidate");
    List<Row> rows = c.db.list(
        Views.JOB_SELECT.replaceFirst("FROM jobs j ", ", sv.saved_at AS saved_at FROM jobs j ") + "JOIN saved_jobs sv ON sv.job_id=j.id AND sv.candidate_id=? WHERE j.status='published' ORDER BY sv.saved_at DESC",
        cand.id(), cand.id(), cand.id());
    return Views.withSkills(c.db, rows);
  }
  private static Object save(Ctx c, long id) {
    Row cand = c.requireRole("candidate");
    visibleJob(c.db, id);
    c.db.exec("INSERT IGNORE INTO saved_jobs(candidate_id,job_id,saved_at) VALUES(?,?,?)", cand.id(), id, Sql.nowUtc());
    return Map.of("isSaved", true);
  }
  private static Object unsave(Ctx c, long id) {
    Row cand = c.requireRole("candidate");
    c.db.exec("DELETE FROM saved_jobs WHERE candidate_id=? AND job_id=?", cand.id(), id);
    return Map.of("isSaved", false);
  }
}
