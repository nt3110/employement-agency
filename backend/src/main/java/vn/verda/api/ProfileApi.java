package vn.verda.api;

import java.util.Map;
import java.util.regex.Pattern;
import vn.verda.core.Ctx;
import vn.verda.core.Router;
import vn.verda.core.Row;
import vn.verda.core.Sql;

public final class ProfileApi {
  private ProfileApi() {}
  private static final Pattern PHONE = Pattern.compile("^[+]?\\d+$");
  public static void register(Router r) {
    r.add("GET", "/me", (c, id) -> view(c));
    r.add("PATCH", "/me", ProfileApi::update);
    r.add("PUT", "/me/ai-consent", (c, id) -> {
      Row cand = c.requireRole("candidate");
      c.db.exec("UPDATE candidate_profiles SET ai_consent_at=?, updated_at=?, updated_by=? WHERE user_id=?",
          c.body.truthy("enabled") ? Sql.nowUtc() : null, Sql.nowUtc(), cand.id(), cand.id());
      return view(c);
    });
  }
  private static Row view(Ctx c) {
    Row cand = c.requireRole("candidate");
    Row p = c.db.one("SELECT * FROM candidate_profiles WHERE user_id=?", cand.id());
    if (p == null) throw Views.notFound("Hồ sơ");
    Row u = c.db.one("SELECT * FROM users WHERE id=?", cand.id());
    return Views.row(
        "fullName", u.str("fullName"), "email", u.str("email"), "phone", u.str("phone"),
        "locationId", p.get("locationId"), "isSearchable", p.bool("isSearchable"),
        "aiConsent", p.get("aiConsentAt") != null);
  }
  private static Object update(Ctx c, long x) {
    Row cand = c.requireRole("candidate");
    String fullName = c.body.str("fullName");
    String phone = c.body.str("phone");
    Double loc = c.body.numOrNull("locationId");
    Views.requireField(!fullName.isEmpty() && fullName.length() <= 150, "Họ tên phải từ 1 đến 150 ký tự.", "fullName", "Nhập họ tên từ 1 đến 150 ký tự.");
    Views.requireField(phone.isEmpty() || (PHONE.matcher(phone).matches() && phone.length() <= 20), "Số điện thoại không hợp lệ.", "phone", "Số điện thoại không hợp lệ.");
    Views.requireField(
        loc == null || (Views.isLong(loc) && c.db.count("SELECT COUNT(*) FROM categories WHERE id=? AND type='location'", loc.longValue()) == 1),
        "Chọn địa điểm hợp lệ.", "locationId", "Chọn địa điểm hợp lệ.");
    var now = Sql.nowUtc();
    c.db.exec("UPDATE users SET full_name=?, phone=?, updated_at=?, updated_by=? WHERE id=?", fullName, phone.isEmpty() ? null : phone, now, cand.id(), cand.id());
    c.db.exec("UPDATE candidate_profiles SET location_id=?, is_searchable=?, updated_at=?, updated_by=? WHERE user_id=?",
        loc == null ? null : loc.longValue(), c.body.truthy("isSearchable") ? 1 : 0, now, cand.id(), cand.id());
    return view(c);
  }
}