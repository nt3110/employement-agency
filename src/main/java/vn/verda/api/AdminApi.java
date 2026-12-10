package vn.verda.api;

import java.util.ArrayList;
import java.util.List;
import vn.verda.core.ApiException;
import vn.verda.core.Ctx;
import vn.verda.core.Router;
import vn.verda.core.Row;
import vn.verda.core.Sql;
import vn.verda.core.Support;

public final class AdminApi {
  private AdminApi() {}
  public static void register(Router r) {
    r.add("GET", "/admin/stats", (c, id) -> {
      c.requireRole("admin");
      List<Row> jobs = pendingJobs(c.db);
      List<Row> companies = pendingCompanies(c.db);
      return Views.row(
          "pendingJobs", (long) jobs.size(), "pendingCompanies", (long) companies.size(),
          "users", c.db.count("SELECT COUNT(*) FROM users"),
          "openJobs", c.db.count("SELECT COUNT(*) FROM jobs j WHERE " + Views.OPEN, Views.today()),
          "lockedUsers", c.db.count("SELECT COUNT(*) FROM users WHERE status='locked'"),
          "latestPendingJobs", jobs.stream().limit(5).toList(),
          "latestPendingCompanies", companies.stream().limit(5).toList());
    });
    r.add("GET", "/admin/jobs", (c, id) -> { c.requireRole("admin"); return pendingJobs(c.db); });
    r.add("GET", "/admin/companies", (c, id) -> { c.requireRole("admin"); return pendingCompanies(c.db); });
    r.add("GET", "/admin/users", AdminApi::listUsers);
    r.add("POST", "/admin/users/:id/lock", (c, id) -> setLock(c, id, true));
    r.add("POST", "/admin/users/:id/unlock", (c, id) -> setLock(c, id, false));
    r.add("POST", "/admin/jobs/:id/approve", (c, id) -> review(c, id, true, false));
    r.add("POST", "/admin/jobs/:id/reject", (c, id) -> review(c, id, true, true));
    r.add("POST", "/admin/companies/:id/verify", (c, id) -> review(c, id, false, false));
    r.add("POST", "/admin/companies/:id/reject", (c, id) -> review(c, id, false, true));
  }
  private static List<Row> pendingJobs(Sql db) {
    List<Row> rows = db.list(
        Views.JOB_SELECT + "WHERE j.status='pending' ORDER BY j.created_at DESC, j.id DESC", 0L, 0L);
    for (Row j : rows)
      j.put("submittedBy", db.one("SELECT full_name FROM users WHERE id=?", j.lng("createdBy")) == null ? "—"
          : db.one("SELECT full_name FROM users WHERE id=?", j.lng("createdBy")).str("fullName"));
    return Views.withSkills(db, rows);
  }
  private static final String CONTACT =
      "COALESCE(cr.full_name, (SELECT u2.full_name FROM company_members m JOIN users u2 ON u2.id=m.user_id WHERE m.company_id=co.id ORDER BY m.created_at LIMIT 1), '—') AS owner_name,"
          + " COALESCE(cr.email, (SELECT u2.email FROM company_members m JOIN users u2 ON u2.id=m.user_id WHERE m.company_id=co.id ORDER BY m.created_at LIMIT 1), '—') AS owner_email";
  private static List<Row> pendingCompanies(Sql db) {
    return db.list("SELECT co.*, " + CONTACT + " FROM companies co LEFT JOIN users cr ON cr.id=co.created_by WHERE co.status='pending' ORDER BY co.created_at DESC, co.id DESC");
  }
  private static Object listUsers(Ctx c, long x) {
    c.requireRole("admin");
    StringBuilder w = new StringBuilder("WHERE 1=1");
    List<Object> p = new ArrayList<>();
    String q = c.q("q");
    if (!q.isEmpty()) {
      w.append(" AND (u.full_name LIKE ? OR u.email LIKE ?)");
      String like = "%" + q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
      p.add(like); p.add(like);
    }
    if (!c.q("status").isEmpty()) { w.append(" AND u.status=?"); p.add(c.q("status")); }
    if (!c.q("role").isEmpty()) { w.append(" AND u.role=?"); p.add(c.q("role")); }
    long total = c.db.count("SELECT COUNT(*) FROM users u " + w, p.toArray());
    int size = Views.pageSize(c.q("size"));
    int page = Views.pageNo(c.q("page"), total, size);
    p.add(size);
    p.add((page - 1) * size);
    List<Row> rows = c.db.list(
        "SELECT u.id, u.full_name, u.email, u.role, u.status, u.created_at, co.id AS company_id, co.name AS company_name, co.status AS company_status"
            + " FROM users u LEFT JOIN company_members m ON m.user_id=u.id LEFT JOIN companies co ON co.id=m.company_id "
            + w + " ORDER BY u.id LIMIT ? OFFSET ?", p.toArray());
    return Views.page(rows, total, page, size);
  }
  private static Object setLock(Ctx c, long id, boolean lock) {
    Row admin = c.requireRole("admin");
    Row u = c.db.one("SELECT * FROM users WHERE id=?", id);
    if (u == null) throw Views.notFound("Người dùng");
    Views.require(u.id() != admin.id(), "FORBIDDEN", "Không thể tự khóa tài khoản.");
    c.db.exec("UPDATE users SET status=?, updated_at=?, updated_by=? WHERE id=?", lock ? "locked" : "active", Sql.nowUtc(), admin.id(), id);
    Support.audit(c, lock ? "LOCK_USER" : "UNLOCK_USER", "user", id, null);
    return Views.publicUser(c.db, c.db.one("SELECT * FROM users WHERE id=?", id));
  }
  private static Object review(Ctx c, long id, boolean isJob, boolean reject) {
    Row admin = c.requireRole("admin");
    Sql db = c.db;
    String table = isJob ? "jobs" : "companies";
    Row t = db.one("SELECT * FROM " + table + " WHERE id=?", id);
    if (t == null) throw Views.notFound(isJob ? "Tin tuyển dụng" : "Công ty");
    Views.require("pending".equals(t.str("status")), "CONFLICT", "Mục này không còn ở trạng thái chờ.");
    String reason = c.body.str("reason");
    Views.requireField(!reject || (!reason.isEmpty() && reason.length() <= 500), "Nhập lý do tối đa 500 ký tự.", "reason", "Nhập lý do dài từ 1 đến 500 ký tự.");
    var now = Sql.nowUtc();
    String status = reject ? "rejected" : isJob ? "published" : "verified";
    db.exec("UPDATE " + table + " SET status=?, reviewed_by=?, reviewed_at=?, reject_reason=?, updated_at=?, updated_by=? WHERE id=?",
        status, admin.id(), now, reject ? reason : null, now, admin.id(), id);
    if (isJob && !reject) db.exec("UPDATE jobs SET published_at=? WHERE id=?", now, id);
    String action = (reject ? "REJECT_" : isJob ? "APPROVE_" : "VERIFY_") + (isJob ? "JOB" : "COMPANY");
    Support.audit(c, action, isJob ? "job" : "company", id, reason.isEmpty() ? null : reason);
    Long target;
    if (isJob) target = t.lng("createdBy");
    else {
      Row contact = db.one(
          "SELECT u.id FROM companies co LEFT JOIN users u ON u.id=COALESCE(co.created_by,(SELECT m.user_id FROM company_members m WHERE m.company_id=co.id ORDER BY m.created_at LIMIT 1)) WHERE co.id=?", id);
      target = contact == null ? null : contact.lng("id");
    }
    Support.notify(db, target, "Kết quả kiểm duyệt", isJob ? t.str("title") : t.str("name"),
        isJob ? "employer/jobs.html" : "employer/dashboard.html");
    return db.one("SELECT * FROM " + table + " WHERE id=?", id);
  }
}