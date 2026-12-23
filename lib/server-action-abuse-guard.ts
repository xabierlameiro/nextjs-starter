import { headers } from "next/headers";
import { type AppResult, err, ok, RateLimitError } from "@/lib/errors";
import { resolveClientIp } from "@/lib/ip";
import { createRateLimiter } from "@/lib/rate-limit";
import "server-only";

type ServerActionGuardOptions = {
  /** Maximum number of calls allowed within the rolling window. */
  max: number;
  /** Rolling window duration in milliseconds. */
  windowMs: number;
};

type ServerActionGuard = {
  /** Returns `err(RateLimitError)` when the caller has used up the window. */
  check: () => Promise<AppResult<void>>;
};

/**
 * Rate limit per client IP for public Server Actions. Create the guard once at module
 * level and call `check()` first in the action.
 *
 * The key is the IP alone. Headers such as User-Agent come from the caller, who could
 * change them on each request to get a new quota.
 *
 * Counts are kept in process memory. With several instances, use
 * `createDistributedRateLimiter` from `@/lib/rate-limit`.
 */
export function createServerActionGuard(
  options: ServerActionGuardOptions,
): ServerActionGuard {
  const limiter = createRateLimiter(options);

  return {
    async check(): Promise<AppResult<void>> {
      const result = limiter.check(resolveClientIp(await headers()));

      if (!result.isAllowed) {
        return err(new RateLimitError(result.retryAfterSeconds));
      }

      return ok(undefined);
    },
  };
}
