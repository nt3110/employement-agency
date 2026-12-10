package vn.verda.core;

import com.google.gson.JsonElement;
import com.google.gson.JsonParser;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Types;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Set;

public final class Sql {
  private static final Set<String> BOOLEAN_LABELS =
      Set.of("is_default", "is_negotiable", "is_searchable", "is_read", "company_verified", "is_saved", "has_applied");
  private final Connection con;
  public Sql(Connection con) {
    this.con = con;
  }
  public static String camel(String s) {
    StringBuilder b = new StringBuilder();
    boolean up = false;
    for (char ch : s.toCharArray()) {
      if (ch == '_') up = true;
      else {
        b.append(up ? Character.toUpperCase(ch) : ch);
        up = false;
      }
    }
    return b.toString();
  }
  public static String marks(int n) {
    return String.join(",", java.util.Collections.nCopies(n, "?"));
  }
  public static LocalDateTime nowUtc() {
    return LocalDateTime.now(ZoneOffset.UTC);
  }
  private PreparedStatement prepare(String sql, boolean keys, Object[] params) throws SQLException {
    PreparedStatement ps =
        keys ? con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS) : con.prepareStatement(sql);
    for (int i = 0; i < params.length; i++) {
      Object v = params[i];
      if (v instanceof Instant t) v = LocalDateTime.ofInstant(t, ZoneOffset.UTC);
      else if (v instanceof JsonElement j) v = j.toString();
      ps.setObject(i + 1, v);
    }
    return ps;
  }
  public List<Row> list(String sql, Object... params) {
    try (PreparedStatement ps = prepare(sql, false, params);
        ResultSet rs = ps.executeQuery()) {
      ResultSetMetaData md = rs.getMetaData();
      int n = md.getColumnCount();
      List<Row> out = new ArrayList<>();
      while (rs.next()) {
        Row row = new Row();
        for (int i = 1; i <= n; i++) {
          String label = md.getColumnLabel(i);
          row.put(camel(label), convert(rs, i, md.getColumnType(i), label));
        }
        out.add(row);
      }
      return out;
    } catch (SQLException e) {
      throw new IllegalStateException(e.getMessage() + " | " + sql, e);
    }
  }
  public Row one(String sql, Object... params) {
    List<Row> rows = list(sql, params);
    return rows.isEmpty() ? null : rows.get(0);
  }
  public long count(String sql, Object... params) {
    Row r = one(sql, params);
    return r == null ? 0 : ((Number) r.values().iterator().next()).longValue();
  }
  public int exec(String sql, Object... params) {
    try (PreparedStatement ps = prepare(sql, false, params)) {
      return ps.executeUpdate();
    } catch (SQLException e) {
      throw new IllegalStateException(e.getMessage() + " | " + sql, e);
    }
  }
  public long insert(String sql, Object... params) {
    try (PreparedStatement ps = prepare(sql, true, params)) {
      ps.executeUpdate();
      try (ResultSet k = ps.getGeneratedKeys()) {
        return k.next() ? k.getLong(1) : 0;
      }
    } catch (SQLException e) {
      throw new IllegalStateException(e.getMessage() + " | " + sql, e);
    }
  }
  public void batchInsertPairs(String sql, long first, Collection<Long> seconds) {
    for (Long s : seconds) exec(sql, first, s);
  }
  private static Object convert(ResultSet rs, int i, int type, String label) throws SQLException {
    Object v;
    if (type == Types.TIMESTAMP) {
      LocalDateTime t = rs.getObject(i, LocalDateTime.class);
      return t == null ? null : t.toInstant(ZoneOffset.UTC).toString();
    } else if (type == Types.DATE) {
      LocalDate d = rs.getObject(i, LocalDate.class);
      return d == null ? null : d.toString();
    }
    v = rs.getObject(i);
    if (v == null) return null;
    if (label.equals("cv_snapshot")) return JsonParser.parseString(v.toString());
    if (BOOLEAN_LABELS.contains(label)) return v instanceof Boolean ? v : ((Number) v).intValue() != 0;
    if (v instanceof BigDecimal b) return b.doubleValue();
    if (v instanceof Integer || v instanceof Short || v instanceof Byte) return ((Number) v).longValue();
    return v;
  }
}
