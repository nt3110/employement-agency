package vn.verda.core;

import java.io.InputStream;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Properties;

public final class AppConfig {
  private static final Properties P = new Properties();
  static {
    try (InputStream in = AppConfig.class.getResourceAsStream("/verda.properties")) {
      if (in != null) P.load(in);
    } catch (Exception e) {
      throw new ExceptionInInitializerError(e);
    }
  }
  private AppConfig() {}
  private static String get(String envName, String propName) {
    String v = System.getProperty(envName);
    if (v == null) v = System.getenv(envName);
    return v != null ? v : P.getProperty(propName, "");
  }
  public static String dbUrl() { return get("DB_URL", "db.url"); }
  public static String dbUser() { return get("DB_USER", "db.user"); }
  public static String dbPassword() { return get("DB_PASSWORD", "db.password"); }
  public static ZoneId zone() { return ZoneId.of(get("APP_ZONE", "app.zone")); }
  public static LocalDate today() { return LocalDate.now(zone()); }
}
