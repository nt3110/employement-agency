package vn.verda.core;

import java.time.LocalDate;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public final class Support {
  private Support() {}
  public static String clip(String s, int max) {
    return s == null ? null : s.length() > max ? s.substring(0, max) : s;
  }
  public static void notify(Sql db, Long userId, String title, String message, String link) {
    if (userId == null) return;
    db.exec(
        "INSERT INTO notifications(user_id,title,message,link_url,is_read,created_at) VALUES(?,?,?,?,0,?)",
        userId, clip(title, 180), clip(message, 500), link, Sql.nowUtc());
  }
  public static void audit(Ctx c, String action, String entityType, Long entityId, String detail) {
    Row actor = c.user();
    c.db.exec(
        "INSERT INTO audit_logs(actor_id,action,entity_type,entity_id,detail,ip_address,created_at) VALUES(?,?,?,?,?,?,?)",
        actor == null ? null : actor.id(), action, entityType, entityId, clip(detail, 500), c.ip(), Sql.nowUtc());
  }
  public static void auditAs(Sql db, Long actorId, String ip, String action, String entityType, Long entityId, String detail) {
    db.exec(
        "INSERT INTO audit_logs(actor_id,action,entity_type,entity_id,detail,ip_address,created_at) VALUES(?,?,?,?,?,?,?)",
        actorId, action, entityType, entityId, clip(detail, 500), ip, Sql.nowUtc());
  }
  public static void touch(Sql db, String table, String idCol, long id, long actorId) {
    db.exec("UPDATE " + table + " SET updated_at=?, updated_by=? WHERE " + idCol + "=?", Sql.nowUtc(), actorId, id);
  }
  public static LocalDate today() {
    return AppConfig.today();
  }
  public static final java.util.List<String> PIPELINE = java.util.List.of("submitted", "screening", "interview", "offer", "hired");
  public static final java.util.Set<String> FINAL = java.util.Set.of("hired", "rejected", "withdrawn");
  public static boolean canWithdraw(String status) {
    return !FINAL.contains(status);
  }
  public static java.util.List<String> nextStatuses(String status) {
    int i = PIPELINE.indexOf(status);
    if (!canWithdraw(status) || i < 0) return java.util.List.of();
    java.util.List<String> out = new java.util.ArrayList<>(PIPELINE.subList(i + 1, PIPELINE.size()));
    out.add("rejected");
    return out;
  }
  public static final class Window {
    private static final long MS = 10 * 60 * 1000L;
    private final Map<String, Deque<Long>> hits = new ConcurrentHashMap<>();
    public synchronized int count(String key) {
      Deque<Long> d = hits.get(key);
      if (d == null) return 0;
      long now = System.currentTimeMillis();
      while (!d.isEmpty() && now - d.peekFirst() >= MS) d.pollFirst();
      return d.size();
    }
    public synchronized void add(String key) {
      hits.computeIfAbsent(key, k -> new ArrayDeque<>()).addLast(System.currentTimeMillis());
    }
    public synchronized void clear(String key) {
      hits.remove(key);
    }
  }
}
