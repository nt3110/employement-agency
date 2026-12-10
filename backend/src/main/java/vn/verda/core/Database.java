package vn.verda.core;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.sql.Connection;
import java.sql.SQLException;

public final class Database {
  private static volatile HikariDataSource ds;
  private Database() {}
  public static synchronized void init() {
    if (ds != null) return;
    HikariConfig cfg = new HikariConfig();
    cfg.setJdbcUrl(AppConfig.dbUrl());
    cfg.setUsername(AppConfig.dbUser());
    cfg.setPassword(AppConfig.dbPassword());
    cfg.setMaximumPoolSize(10);
    cfg.setPoolName("verda");
    ds = new HikariDataSource(cfg);
  }
  public static Connection connection() throws SQLException {
    if (ds == null) init();
    return ds.getConnection();
  }
  public static synchronized void close() {
    if (ds != null) ds.close();
    ds = null;
  }
}
