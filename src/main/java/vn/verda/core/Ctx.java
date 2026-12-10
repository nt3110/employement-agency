package vn.verda.core;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Arrays;
import java.util.Map;

public final class Ctx {
  public final HttpServletRequest req;
  public final Sql db;
  public final Map<String, String> query;
  public final Body body;
  private Row user;
  public Ctx(HttpServletRequest req, Sql db, Map<String, String> query, Body body) {
    this.req = req;
    this.db = db;
    this.query = query;
    this.body = body;
    var session = req.getSession(false);
    Object uid = session == null ? null : session.getAttribute("uid");
    if (uid instanceof Long id) {
      Row u = db.one("SELECT * FROM users WHERE id=?", id);
      if (u != null && "active".equals(u.str("status"))) user = u;
    }
  }
  public Row user() {
    return user;
  }
  public String q(String k) {
    String v = query.get(k);
    return v == null ? "" : v.trim();
  }
  public Row requireRole(String... roles) {
    if (user == null) throw new ApiException("UNAUTHENTICATED", "Vui lòng đăng nhập.");
    if (!Arrays.asList(roles).contains(user.str("role")))
      throw new ApiException("FORBIDDEN", "Bạn không có quyền thực hiện thao tác này.");
    return user;
  }
  public Row employerCompany() {
    Row e = requireRole("employer");
    Row c =
        db.one(
            "SELECT c.* FROM companies c JOIN company_members m ON m.company_id=c.id WHERE m.user_id=?",
            e.id());
    if (c == null) throw new ApiException("NOT_FOUND", "Công ty không tồn tại.");
    return c;
  }
  public String ip() {
    return req.getRemoteAddr();
  }
  public void login(long userId) {
    var old = req.getSession(false);
    if (old != null) old.invalidate();
    req.getSession(true).setAttribute("uid", userId);
    user = db.one("SELECT * FROM users WHERE id=?", userId);
  }
  public void logout() {
    var s = req.getSession(false);
    if (s != null) s.invalidate();
    user = null;
  }
}
