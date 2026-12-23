import type { Result } from "neverthrow";

// Re-export neverthrow primitives so project code imports from @/lib/errors,
// not directly from the library. Swapping the library only requires one file change.
export { err, ok } from "neverthrow";
export type { Result } from "neverthrow";

/** Convenience alias: expected success/failure result for one AppError type. */
export type AppResult<value> = Result<value, AppError>;

/**
 * Base application error.
 * Extend it for errors of your domain, as `RateLimitError` does.
 */
export class AppError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor(message: string, code: string, statusCode = 500) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    // Restore prototype chain (required when extending built-ins in TypeScript)
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Thrown when a client exceeds the allowed request rate.
 * Maps to HTTP 429.
 */
export class RateLimitError extends AppError {
  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds = 60) {
    super(
      `Too many requests — retry after ${retryAfterSeconds}s`,
      "RATE_LIMIT_EXCEEDED",
      429,
    );
    this.name = "RateLimitError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
