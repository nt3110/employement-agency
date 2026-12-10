package vn.verda.api;

import java.util.Map;
import java.util.regex.Pattern;
import org.mindrot.jbcrypt.BCrypt;
import vn.verda.core.ApiException;
import vn.verda.core.Ctx;
import vn.verda.core.Router;
import vn.verda.core.Row;
import vn.verda.core.Sql;
import vn.verda.core.Support;

public final class AuthApi {
  private AuthApi() {}
  private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
  private static final Support.Window LOGIN = new Support.Window();
  private static final String TOO_MANY = "Bạn nhập sai quá nhiều lần. Hãy thử lại sau 10 phút.";
  private static boolean validEmail(String e) {
    return e.length() <= 255 && EMAIL.matcher(e).matches();
  }
  public static void register(Router r) {
    r.add("GET", "/auth/session", (c, id) -> c.user() == null ? null : Views.publicUser(c.db, c.user()));
    r.add("POST", "/auth/login", (c, id) -> {
      String email = c.body.str("email").toLowerCase();
      String password = c.body.has("password") && c.body.raw("password") != null ? c.body.raw("password").getAsString() : "";
      Views.require(LOGIN.count(email) < 5, "THROTTLED", TOO_MANY);
      Row u = c.db.one("SELECT * FROM users WHERE email=?", email);
      if (u == null || !BCrypt.checkpw(password, u.str("passwordHash"))) {
        LOGIN.add(email);
        if (LOGIN.count(email) >= 5) throw new ApiException("THROTTLED", TOO_MANY);
        throw new ApiException("LOGIN_FAILED", "Email hoặc mật khẩu không đúng.");
      }
      Views.require("active".equals(u.str("status")), "LOCKED", "Tài khoản đã bị khóa.");
      LOGIN.clear(email);
      c.login(u.id());
      Support.audit(c, "LOGIN", "user", u.id(), null);
      return Views.publicUser(c.db, u);
    });
    r.add("POST", "/auth/logout", (c, id) -> {
      if (c.user() != null) Support.audit(c, "LOGOUT", "user", c.user().id(), null);
      c.logout();
      return Map.of("ok", true);
    });
    r.add("GET", "/users/email-availability", (c, id) -> {
      String email = c.q("email").toLowerCase();
      boolean ok = validEmail(email) && c.db.count("SELECT COUNT(*) FROM users WHERE email=?", email) == 0;
      return Map.of("available", ok);
    });
    r.add("POST", "/auth/register", (c, id) -> {
      Sql db = c.db;
      String email = c.body.str("email").toLowerCase();
      String fullName = c.body.str("fullName");
      String companyName = c.body.str("companyName");
      String password = c.body.raw("password") == null ? "" : c.body.raw("password").getAsString();
      String confirm = c.body.raw("confirmPassword") == null ? null : c.body.raw("confirmPassword").getAsString();
      String role = c.body.str("role");
      String phone = c.body.str("phone");
      Views.requireField(validEmail(email), "Email không hợp lệ.", "email", "Email không hợp lệ.");
      if (db.count("SELECT COUNT(*) FROM users WHERE email=?", email) > 0)
        throw new ApiException("DUPLICATE", "Email này đã được dùng.", Map.of("email", "Email đã tồn tại."));
      Views.requireField(!fullName.isEmpty() && fullName.length() <= 150, "Họ tên phải từ 1 đến 150 ký tự.", "fullName", "Nhập họ tên từ 1 đến 150 ký tự.");
      Views.requireField(
          password.length() >= 8 && password.matches(".*[A-Za-z].*") && password.matches(".*\\d.*"),
          "Mật khẩu phải có ít nhất 8 ký tự, gồm chữ và số.", "password", "Dùng ít nhất 8 ký tự, gồm chữ và số.");
      Views.requireField(password.equals(confirm), "Hai mật khẩu không trùng khớp.", "confirmPassword", "Hai mật khẩu không trùng khớp.");
      Views.requireField(phone.isEmpty() || (phone.matches("^[+]?\\d+$") && phone.length() <= 20), "Số điện thoại không hợp lệ.", "phone", "Số điện thoại không hợp lệ.");
      Views.require(role.equals("candidate") || role.equals("employer"), "VALIDATION", "Vai trò không hợp lệ.");
      Views.requireField(!role.equals("employer") || (!companyName.isEmpty() && companyName.length() <= 200),
          "Nhập tên công ty tối đa 200 ký tự.", "companyName", "Nhập tên công ty tối đa 200 ký tự.");
      var now = Sql.nowUtc();
      long userId = db.insert(
          "INSERT INTO users(email,password_hash,full_name,phone,role,status,created_at,updated_at) VALUES(?,?,?,?,?, 'active',?,?)",
          email, BCrypt.hashpw(password, BCrypt.gensalt(10)), fullName, phone.isEmpty() ? null : phone, role, now, now);
      db.exec("UPDATE users SET created_by=?, updated_by=? WHERE id=?", userId, userId, userId);
      if (role.equals("candidate")) {
        db.exec("INSERT INTO candidate_profiles(user_id,is_searchable,updated_at,updated_by) VALUES(?,0,?,?)", userId, now, userId);
      } else {
        long companyId = db.insert(
            "INSERT INTO companies(name,status,created_at,updated_at,created_by,updated_by) VALUES(?, 'pending',?,?,?,?)",
            companyName, now, now, userId, userId);
        db.exec("INSERT INTO company_members(user_id,company_id,created_at) VALUES(?,?,?)", userId, companyId, now);
      }
      c.login(userId);
      Support.audit(c, "REGISTER", "user", userId, "{\"role\":\"" + role + "\"}");
      return Views.publicUser(db, c.user());
    });
  }
}
