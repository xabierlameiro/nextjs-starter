import { headers } from "next/headers";
import { type AppResult, err, ok, RateLimitError } from "@/lib/errors";
import { resolveClientIp } from "@/lib/ip";
import { logger } from "@/lib/logger";
import {
  createDistributedRateLimiter,
  createRateLimiter,
} from "@/lib/rate-limit";
import "server-only";

type ServerActionGuardOptions = {
  /** Maximum number of calls allowed within the rolling window. */
  max: number;
  /** Unique per guard. Guards with the same name share their counts in Upstash. */
  name: string;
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
 * Counts are shared between instances when Upstash is configured, and kept in process
 * memory otherwise. If Upstash fails, each instance keeps limiting on its own.
 */
export function createServerActionGuard(
  options: ServerActionGuardOptions,
): ServerActionGuard {
  const limiter = createDistributedRateLimiter(options);
  const localLimiter = createRateLimiter(options);

  return {
    async check(): Promise<AppResult<void>> {
      const ip = resolveClientIp(await headers());
      const result = (await limiter.check(ip)).unwrapOr(null);
      if (result === null)
        logger.warn("rate limit store failed", { name: options.name });
      const { isAllowed, retryAfterSeconds } = result ?? localLimiter.check(ip);

      if (!isAllowed) {
        return err(new RateLimitError(retryAfterSeconds));
      }

      return ok(undefined);
    },
  };
}
