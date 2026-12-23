import type { Result, ResultAsync } from "neverthrow";
import type { z } from "zod";

// Re-export neverthrow primitives so project code imports from @/lib/errors,
// not directly from the library. Swapping the library only requires one file change.
export { err, ok, ResultAsync } from "neverthrow";
export type { Result } from "neverthrow";

/** Convenience alias: expected success/failure result for one AppError type. */
export type AppResult<value> = Result<value, AppError>;

/** Async variant of AppResult. */
export type AsyncAppResult<value> = ResultAsync<value, AppError>;

/**
 * Base application error.
 * Extend this for all domain-specific errors.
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
 * Thrown when a requested resource cannot be found.
 * Maps to HTTP 404.
 */
export class NotFoundError extends AppError {
  constructor(resource = "Resource") {
    super(`${resource} not found`, "NOT_FOUND", 404);
    this.name = "NotFoundError";
  }
}

/**
 * Thrown when user input fails schema validation.
 * Maps to HTTP 422.
 */
export class ValidationError extends AppError {
  readonly issues: z.core.$ZodIssue[];

  constructor(message = "Invalid input data", issues: z.core.$ZodIssue[] = []) {
    super(message, "VALIDATION_ERROR", 422);
    this.name = "ValidationError";
    this.issues = issues;
  }
}

/**
 * Thrown when an upstream service or dependency is unavailable.
 * Maps to HTTP 503.
 */
export class ServiceUnavailableError extends AppError {
  constructor(service = "Service") {
    super(`${service} is temporarily unavailable`, "SERVICE_UNAVAILABLE", 503);
    this.name = "ServiceUnavailableError";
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

/**
 * Type guard to check whether an unknown value is an AppError.
 */
export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

/**
 * Returns the HTTP status code for any error.
 * Defaults to 500 for non-AppError instances.
 */
export function getStatusCode(error: unknown): number {
  if (isAppError(error)) return error.statusCode;
  return 500;
}
