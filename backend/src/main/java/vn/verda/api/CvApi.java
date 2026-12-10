package vn.verda.api;

import java.util.List;
import java.util.Map;
import java.util.Set;
import vn.verda.core.ApiException;
import vn.verda.core.Ctx;
import vn.verda.core.Router;
import vn.verda.core.Row;
import vn.verda.core.Sql;
import vn.verda.core.Support;

public final class CvApi {
  private CvApi() {}
  static final Set<String> TEMPLATES = Set.of("elegant", "two_column", "minimal", "classic");
  private static final Support.Window AI = new Support.Window();
  public static void register(Router r) {
    r.add("GET", "/cvs", (c, id) -> {
      Row cand = c.requireRole("candidate");
      List<Row> cvs = c.db.list("SELECT * FROM cvs WHERE candidate_id=? ORDER BY id", cand.id());
      cvs.forEach(cv -> attachSkills(c.db, cv));
      return cvs;
    });
    r.add("GET", "/cvs/:id", (c, id) -> attachSkills(c.db, owned(c, id)));
    r.add("POST", "/cvs", (c, id) -> save(c, null));
    r.add("PUT", "/cvs/:id", (c, id) -> save(c, id));
    r.add("POST", "/cvs/:id/default", (c, id) -> {
      Row cv = owned(c, id);
      chooseDefault(c, cv);
      return attachSkills(c.db, c.db.one("SELECT * FROM cvs WHERE id=?", id));
    });
    r.add("DELETE", "/cvs/:id", (c, id) -> {
      Row cv = owned(c, id);
      Views.require(c.db.count("SELECT COUNT(*) FROM applications WHERE cv_id=?", id) == 0, "CV_IN_USE", "Không thể xóa CV đã dùng để ứng tuyển.");
      c.db.exec("DELETE FROM cv_skills WHERE cv_id=?", id);
      c.db.exec("DELETE FROM cvs WHERE id=?", id);
      if (cv.bool("isDefault")) {
        Row rep = c.db.one("SELECT * FROM cvs WHERE candidate_id=? ORDER BY id LIMIT 1", c.user().id());
        if (rep != null) chooseDefault(c, rep);
      }
      return Map.of("ok", true);
    });
    r.add("POST", "/ai/suggest-summary", CvApi::suggest);
  }
  static Row owned(Ctx c, long id) {
    Row cand = c.requireRole("candidate");
    Row cv = c.db.one("SELECT * FROM cvs WHERE id=?", id);
    if (cv == null) throw Views.notFound("CV");
    Views.require(cv.lng("candidateId") == cand.id(), "FORBIDDEN", "CV không thuộc tài khoản này.");
    return cv;
  }
  static Row attachSkills(Sql db, Row cv) {
    cv.put("skillIds", db.list("SELECT skill_id FROM cv_skills WHERE cv_id=? ORDER BY skill_id", cv.id()).stream().map(r -> r.lng("skillId")).toList());
    return cv;
  }
  private static void chooseDefault(Ctx c, Row preferred) {
    long cand = c.user().id();
    c.db.exec("UPDATE cvs SET is_default=(id=?), updated_at=?, updated_by=? WHERE candidate_id=? AND is_default <> (id=?)",
        preferred.id(), Sql.nowUtc(), cand, cand, preferred.id());
  }
  private static Object save(Ctx c, Long id) {
    Row cand = c.requireRole("candidate");
    Sql db = c.db;
    Row existing = id == null ? null : owned(c, id);
    boolean hasCvs = db.count("SELECT COUNT(*) FROM cvs WHERE candidate_id=?", cand.id()) > 0;
    String title = c.body.str("title");
    String summary = c.body.str("summary");
    String tpl = c.body.str("templateCode");
    List<Long> skillIds = c.body.ids("skillIds");
    Views.requireField(!title.isEmpty() && title.length() <= 150, "Nhập tên CV hợp lệ.", "title", "Nhập tên CV từ 1 đến 150 ký tự.");
    Views.requireField(TEMPLATES.contains(tpl), "Chọn mẫu CV hợp lệ.", "templateCode", "Chọn mẫu CV hợp lệ.");
    boolean skillsOk = skillIds.isEmpty()
        || db.count("SELECT COUNT(*) FROM skills WHERE id IN (" + Sql.marks(skillIds.size()) + ")", skillIds.toArray()) == skillIds.size();
    Views.require(summary.length() <= 3000 && skillsOk, "VALIDATION", "Tóm tắt hoặc kỹ năng không hợp lệ.");
    var now = Sql.nowUtc();
    long cvId;
    if (existing == null) {
      cvId = db.insert(
          "INSERT INTO cvs(candidate_id,title,template_code,summary,is_default,created_at,updated_at,created_by,updated_by) VALUES(?,?,?,?,0,?,?,?,?)",
          cand.id(), title, tpl, summary, now, now, cand.id(), cand.id());
    } else {
      cvId = existing.id();
      db.exec("UPDATE cvs SET title=?, template_code=?, summary=?, updated_at=?, updated_by=? WHERE id=?", title, tpl, summary, now, cand.id(), cvId);
    }
    Row cv = db.one("SELECT * FROM cvs WHERE id=?", cvId);
    if (c.body.truthy("isDefault") || !hasCvs) chooseDefault(c, cv);
    db.exec("DELETE FROM cv_skills WHERE cv_id=?", cvId);
    for (Long s : skillIds) db.exec("INSERT INTO cv_skills(cv_id,skill_id) VALUES(?,?)", cvId, s);
    return attachSkills(db, db.one("SELECT * FROM cvs WHERE id=?", cvId));
  }
  private static Object suggest(Ctx c, long x) {
    Row cand = c.requireRole("candidate");
    Views.require(c.db.count("SELECT COUNT(*) FROM candidate_profiles WHERE user_id=? AND ai_consent_at IS NOT NULL", cand.id()) == 1,
        "AI_CONSENT", "Bật đồng ý AI trong Hồ sơ cá nhân trước.");
    String key = String.valueOf(cand.id());
    Views.require(AI.count(key) < 10, "AI_LIMIT", "Đã dùng 10 lượt trong 10 phút. Hãy thử lại.");
    List<Long> ids = c.body.ids("skillIds");
    List<String> names = ids.isEmpty() ? List.of()
        : c.db.list("SELECT name FROM skills WHERE id IN (" + Sql.marks(ids.size()) + ")", ids.toArray()).stream().map(r -> r.str("name")).limit(5).toList();
    boolean en = "en".equals(c.body.str("lang"));
    String t = c.body.str("title");
    t = Support.clip(t, 150);
    String target = t.isEmpty() ? (en ? "Candidate" : "Ứng viên") : t;
    String skills = names.isEmpty() ? (en ? "communication and teamwork" : "giao tiếp và làm việc nhóm") : String.join(", ", names);
    AI.add(key);
    List<String> out = en
        ? List.of(target + " with a focus on " + skills + ". I value measurable results and clear communication.",
            "I bring practical experience in " + skills + " and enjoy improving processes with my team.",
            "As a " + target + ", I use " + skills + " to contribute to customer-focused solutions.")
        : List.of(target + " có thế mạnh về " + skills + ", chú trọng kết quả và phối hợp rõ ràng.",
            "Tôi vận dụng " + skills + " để cải thiện quy trình và giải quyết vấn đề cùng nhóm.",
            target + " chủ động học hỏi và ứng dụng " + skills + " để tạo ra giá trị cho khách hàng.");
    return Map.of("suggestions", out, "used", (long) AI.count(key), "limit", 10L);
  }
}