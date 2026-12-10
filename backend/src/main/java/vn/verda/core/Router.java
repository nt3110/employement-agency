package vn.verda.core;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class Router {
  @FunctionalInterface
  public interface Handler {
    Object handle(Ctx c, long id) throws Exception;
  }
  private record Route(String method, Pattern pattern, Handler handler) {}
  private final List<Route> routes = new ArrayList<>();
  public void add(String method, String path, Handler h) {
    routes.add(new Route(method, Pattern.compile("^" + path.replace(":id", "(\\d+)") + "$"), h));
  }
  public Object dispatch(String method, String path, Ctx c) throws Exception {
    for (Route r : routes) {
      if (!r.method.equals(method)) continue;
      Matcher m = r.pattern.matcher(path);
      if (m.matches()) return r.handler.handle(c, m.groupCount() > 0 ? Long.parseLong(m.group(1)) : 0);
    }
    throw new ApiException("NOT_FOUND", "Không tìm thấy thao tác.");
  }
  public Map<String, Integer> summary() {
    Map<String, Integer> m = new HashMap<>();
    m.put("routes", routes.size());
    return m;
  }
}
