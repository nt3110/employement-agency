package vn.verda.core;

import java.util.Map;

public final class ApiException extends RuntimeException {
  public final String code;
  public final Map<String, String> details;
  public ApiException(String code, String message, Map<String, String> details) {
    super(message);
    this.code = code;
    this.details = details == null ? Map.of() : details;
  }
  public ApiException(String code, String message) {
    this(code, message, null);
  }
  public int status() {
    return switch (code) {
      case "UNAUTHENTICATED", "LOGIN_FAILED" -> 401;
      case "FORBIDDEN", "LOCKED", "AI_CONSENT" -> 403;
      case "NOT_FOUND" -> 404;
      case "DUPLICATE", "CONFLICT", "CV_IN_USE", "CLOSED" -> 409;
      case "THROTTLED", "AI_LIMIT" -> 429;
      default -> 400;
    };
  }
  public static ApiException validation(String message, String field, String fieldMessage) {
    return new ApiException("VALIDATION", message, Map.of(field, fieldMessage));
  }
  public static ApiException validation(String message) {
    return new ApiException("VALIDATION", message);
  }
}
