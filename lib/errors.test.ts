/**
 * @vitest-environment node
 */
import { describe, expect, it } from "vitest";
import { AppError, RateLimitError } from "@/lib/errors";

describe("AppError", () => {
  it("should store message, code, and statusCode", () => {
    const error = new AppError("Something failed", "INTERNAL_ERROR", 500);
    expect(error.message).toBe("Something failed");
    expect(error.code).toBe("INTERNAL_ERROR");
    expect(error.statusCode).toBe(500);
    expect(error.name).toBe("AppError");
  });

  it("should default statusCode to 500", () => {
    const error = new AppError("Fail", "FAIL");
    expect(error.statusCode).toBe(500);
  });

  it("should be an instance of Error", () => {
    const error = new AppError("test", "TEST");
    expect(error).toBeInstanceOf(Error);
  });

  it("should be an instance of AppError", () => {
    const error = new AppError("test", "TEST");
    expect(error).toBeInstanceOf(AppError);
  });
});

describe("RateLimitError", () => {
  it("should carry a 429 status and the seconds to wait", () => {
    const error = new RateLimitError(30);
    expect(error).toBeInstanceOf(AppError);
    expect(error.name).toBe("RateLimitError");
    expect(error.statusCode).toBe(429);
    expect(error.retryAfterSeconds).toBe(30);
  });
});
