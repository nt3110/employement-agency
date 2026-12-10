package vn.verda.core;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonPrimitive;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

public final class Body {
  private final JsonObject o;
  public Body(JsonObject o) {
    this.o = o == null ? new JsonObject() : o;
  }
  public boolean has(String k) {
    return o.has(k);
  }
  public JsonElement raw(String k) {
    JsonElement e = o.get(k);
    return e == null || e.isJsonNull() ? null : e;
  }
  public String str(String k) {
    JsonElement e = raw(k);
    if (e == null) return "";
    return (e.isJsonPrimitive() ? e.getAsString() : e.toString()).trim();
  }
  public double num(String k) {
    String s = str(k);
    if (s.isEmpty()) return Double.NaN;
    try {
      return Double.parseDouble(s);
    } catch (NumberFormatException ex) {
      return Double.NaN;
    }
  }
  public Double numOrNull(String k) {
    return raw(k) == null || str(k).isEmpty() ? null : num(k);
  }
  public boolean truthy(String k) {
    JsonElement e = raw(k);
    if (e == null || !e.isJsonPrimitive()) return false;
    JsonPrimitive p = e.getAsJsonPrimitive();
    if (p.isBoolean()) return p.getAsBoolean();
    if (p.isNumber()) return p.getAsDouble() != 0;
    String s = p.getAsString();
    return !s.isEmpty() && !s.equals("false") && !s.equals("0");
  }
  public List<Long> ids(String k) {
    Set<Long> out = new LinkedHashSet<>();
    JsonElement e = raw(k);
    if (e != null && e.isJsonArray()) {
      JsonArray a = e.getAsJsonArray();
      for (JsonElement x : a) {
        try {
          out.add((long) Double.parseDouble(x.getAsString()));
        } catch (Exception ex) {
          out.add(-1L);
        }
      }
    }
    return new ArrayList<>(out);
  }
}