/** Type tests for lib/errors.ts. Run them with `pnpm test:types`. */
import type { Result } from "neverthrow";
import { expectTypeOf, test } from "vitest";
import type { AppError, AppResult, RateLimitError } from "./errors";

test("should AppError have a code and a status code", () => {
  expectTypeOf<AppError>().toHaveProperty("code").toEqualTypeOf<string>();
  expectTypeOf<AppError>().toHaveProperty("statusCode").toEqualTypeOf<number>();
});

test("should RateLimitError extend AppError", () => {
  expectTypeOf<RateLimitError>().toExtend<AppError>();
});

test("should AppResult<T> alias Result<T, AppError>", () => {
  expectTypeOf<AppResult<string>>().toEqualTypeOf<Result<string, AppError>>();
});
