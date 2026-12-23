/**
 * lib/errors.test-d.ts — Type-level assertions for lib/errors.ts.
 *
 * Verifies that AppError subclasses form the correct inheritance hierarchy,
 * that type guards narrow correctly, and that AppResult/AsyncAppResult
 * generic aliases are assignable to the correct neverthrow types.
 *
 * Run: pnpm test:types
 */

import type { Result } from "neverthrow";
import { expectTypeOf, test } from "vitest";
import type {
  AppError,
  AppResult,
  AsyncAppResult,
  NotFoundError,
  ServiceUnavailableError,
  ValidationError,
} from "./errors";
import { getStatusCode, isAppError } from "./errors";

test("should AppError have required readonly properties", () => {
  expectTypeOf<AppError>().toHaveProperty("code").toEqualTypeOf<string>();
  expectTypeOf<AppError>().toHaveProperty("statusCode").toEqualTypeOf<number>();
});

test("should all subclasses extend AppError", () => {
  expectTypeOf<NotFoundError>().toExtend<AppError>();
  expectTypeOf<ValidationError>().toExtend<AppError>();
  expectTypeOf<ServiceUnavailableError>().toExtend<AppError>();
});

test("should isAppError be a type guard that narrows to AppError", () => {
  expectTypeOf(isAppError).guards.toEqualTypeOf<AppError>();
});

test("should getStatusCode accept unknown and return number", () => {
  expectTypeOf(getStatusCode).parameter(0).toEqualTypeOf<unknown>();
  expectTypeOf(getStatusCode).returns.toEqualTypeOf<number>();
});

test("should AppResult<T> alias Result<T, AppError>", () => {
  expectTypeOf<AppResult<string>>().toEqualTypeOf<Result<string, AppError>>();
  expectTypeOf<AppResult<number>>().toEqualTypeOf<Result<number, AppError>>();
});

test("should AsyncAppResult<T> extend PromiseLike<Result<T, AppError>>", () => {
  expectTypeOf<AsyncAppResult<string>>().toExtend<
    PromiseLike<Result<string, AppError>>
  >();
});
