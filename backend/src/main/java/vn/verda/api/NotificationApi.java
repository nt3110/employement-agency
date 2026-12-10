package vn.verda.api;

import java.util.Map;
import vn.verda.core.Router;
import vn.verda.core.Row;

public final class NotificationApi {
  private NotificationApi() {}
  public static void register(Router r) {
    r.add("GET", "/notifications", (c, id) -> {
      Row u = c.requireRole("candidate", "employer", "admin");
      return c.db.list("SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC, id DESC", u.id());
    });
    r.add("GET", "/notifications/unread-count", (c, id) -> {
      Row u = c.requireRole("candidate", "employer", "admin");
      return Map.of("count", c.db.count("SELECT COUNT(*) FROM notifications WHERE user_id=? AND is_read=0", u.id()));
    });
    r.add("PATCH", "/notifications/:id", (c, id) -> {
      Row u = c.requireRole("candidate", "employer", "admin");
      if (c.db.count("SELECT COUNT(*) FROM notifications WHERE id=? AND user_id=?", id, u.id()) == 0) throw Views.notFound("Thông báo");
      c.db.exec("UPDATE notifications SET is_read=1 WHERE id=?", id);
      return Map.of("ok", true);
    });
    r.add("POST", "/notifications/read-all", (c, id) -> {
      Row u = c.requireRole("candidate", "employer", "admin");
      c.db.exec("UPDATE notifications SET is_read=1 WHERE user_id=?", u.id());
      return Map.of("ok", true);
    });
  }
}
