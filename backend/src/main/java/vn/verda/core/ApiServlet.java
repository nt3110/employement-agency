package vn.verda.core;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.Connection;
import java.util.LinkedHashMap;
import java.util.Map;
import vn.verda.api.AdminApi;
import vn.verda.api.ApplicationApi;
import vn.verda.api.AuthApi;
import vn.verda.api.CvApi;
import vn.verda.api.EmployerApi;
import vn.verda.api.JobApi;
import vn.verda.api.NotificationApi;
import vn.verda.api.ProfileApi;

@WebServlet(urlPatterns = "/api/v1/*", loadOnStartup = 1)
public class ApiServlet extends HttpServlet {
  private static final Gson GSON = new GsonBuilder().serializeNulls().disableHtmlEscaping().create();
  private final Router router = new Router();

  @Override
  public void init() throws ServletException {
    Database.init();
    AuthApi.register(router);
    JobApi.register(router);
    ProfileApi.register(router);
    CvApi.register(router);
    ApplicationApi.register(router);
    NotificationApi.register(router);
    EmployerApi.register(router);
    AdminApi.register(router);
  }

  @Override
  public void destroy() {
    Database.close();
  }

  @Override
  protected void service(HttpServletRequest req, HttpServletResponse resp) throws IOException {
    req.setCharacterEncoding("UTF-8");
    resp.setCharacterEncoding("UTF-8");
    resp.setContentType("application/json");
    resp.setHeader("Cache-Control", "no-store");
    String path = req.getPathInfo() == null ? "/" : req.getPathInfo();
    if (path.length() > 1 && path.endsWith("/")) path = path.substring(0, path.length() - 1);
    try (Connection con = Database.connection()) {
      if ("POST".equals(req.getMethod()) && "/applications".equals(path)) {
        // Ctx loads the session user before the handler takes the job lock. At
        // REPEATABLE READ that would leave the duplicate check on an older snapshot.
        con.setTransactionIsolation(Connection.TRANSACTION_READ_COMMITTED);
      }
      con.setAutoCommit(false);
      try {
        Ctx ctx = new Ctx(req, new Sql(con), queryOf(req), bodyOf(req));
        Object result = router.dispatch(req.getMethod(), path, ctx);
        con.commit();
        resp.setStatus(200);
        resp.getWriter().write(GSON.toJson(result));
      } catch (ApiException e) {
        con.rollback();
        error(resp, e);
      } catch (Exception e) {
        con.rollback();
        log("Unhandled error on " + req.getMethod() + " " + path, e);
        resp.setStatus(500);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("code", "SERVER_ERROR");
        m.put("message", "Lỗi máy chủ.");
        m.put("details", Map.of());
        resp.getWriter().write(GSON.toJson(m));
      }
    } catch (Exception e) {
      log("Database unavailable", e);
      resp.setStatus(503);
      resp.getWriter().write("{\"code\":\"SERVER_ERROR\",\"message\":\"Không kết nối được cơ sở dữ liệu.\",\"details\":{}}");
    }
  }
  private static void error(HttpServletResponse resp, ApiException e) throws IOException {
    resp.setStatus(e.status());
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("code", e.code);
    m.put("message", e.getMessage());
    m.put("details", e.details);
    resp.getWriter().write(GSON.toJson(m));
  }
  private static Map<String, String> queryOf(HttpServletRequest req) {
    Map<String, String> q = new LinkedHashMap<>();
    req.getParameterMap().forEach((k, v) -> q.put(k, v.length > 0 ? v[0] : ""));
    return q;
  }
  private static Body bodyOf(HttpServletRequest req) throws IOException {
    String m = req.getMethod();
    if (!(m.equals("POST") || m.equals("PUT") || m.equals("PATCH"))) return new Body(null);
    String text = new String(req.getInputStream().readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
    if (text.isBlank()) return new Body(null);
    try {
      JsonElement e = JsonParser.parseString(text);
      if (!e.isJsonObject()) throw new ApiException("VALIDATION", "Dữ liệu gửi lên không hợp lệ.");
      JsonObject o = e.getAsJsonObject();
      return new Body(o);
    } catch (com.google.gson.JsonParseException ex) {
      throw new ApiException("VALIDATION", "Dữ liệu gửi lên không hợp lệ.");
    }
  }
}
