package vn.verda.core;

import java.util.LinkedHashMap;

public final class Row extends LinkedHashMap<String, Object> {
  public String str(String k) {
    Object v = get(k);
    return v == null ? null : v.toString();
  }
  public Long lng(String k) {
    Object v = get(k);
    return v == null ? null : ((Number) v).longValue();
  }
  public long id() {
    return lng("id");
  }
  public boolean bool(String k) {
    Object v = get(k);
    return v instanceof Boolean b ? b : v instanceof Number n && n.intValue() != 0;
  }
}
