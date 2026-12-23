import { z } from "zod";
import { env } from "@/lib/env";
import { AppError, err, ok, type Result } from "@/lib/errors";
import "server-only";
/**
 * In-memory sliding window rate limiter.
 *
 * Suitable for single-instance deployments (local dev, single container).
 * For production deployments with multiple replicas, use `createDistributedRateLimiter`
 * which switches to Upstash Redis when `UPSTASH_REDIS_REST_URL` and
 * `UPSTASH_REDIS_REST_TOKEN` are set.
 */

const rateLimiterOptionsSchema = z.object({
  max: z.number().int().min(0),
  windowMs: z.number().int().positive(),
});

const upstashPipelineResultSchema = z.array(z.object({ result: z.number() }));

const UPSTASH_TIMEOUT_MS = 2000;

type RateLimitResult = {
  /** Whether the request is allowed to proceed. */
  isAllowed: boolean;
  /** Remaining requests in the current window (0 when rate-limited). */
  remaining: number;
  /** Seconds to wait before the next request is allowed (0 when allowed). */
  retryAfterSeconds: number;
};

type RateLimiterOptions = {
  /** Maximum number of requests allowed within a single window. */
  max: number;
  /** Rolling window duration in milliseconds. */
  windowMs: number;
};

type RateLimiter = {
  check: (key: string) => RateLimitResult;
};

/**
 * Creates an in-memory sliding window rate limiter.
 *
 * Each call returns an independent limiter instance with its own store,
 * which prevents state leakage between tests and between different routes.
 *
 * @example
 * ```ts
 * const limiter = createRateLimiter({ max: 5, windowMs: 60_000 });
 * const { isAllowed, retryAfterSeconds } = limiter.check(clientIp);
 * if (!isAllowed) {
 *   return new Response("Too Many Requests", {
 *     status: 429,
 *     headers: { "Retry-After": String(retryAfterSeconds) },
 *   });
 * }
 * ```
 */
export function createRateLimiter({
  max,
  windowMs,
}: RateLimiterOptions): RateLimiter {
  rateLimiterOptionsSchema.parse({ max, windowMs });
  // Maps a rate-limit key (e.g., IP address) to an array of request timestamps.
  const store = new Map<string, number[]>();

  return {
    check(key: string): RateLimitResult {
      const now = Date.now();
      const windowStart = now - windowMs;

      // Prune timestamps that have fallen outside the current window.
      const timestamps = (store.get(key) ?? []).filter((t) => t > windowStart);

      if (timestamps.length >= max) {
        // The oldest timestamp in the window determines when the next slot opens.
        const oldestInWindow = timestamps.at(0) ?? now;
        const retryAfterSeconds = Math.ceil(
          (oldestInWindow + windowMs - now) / 1000,
        );
        store.set(key, timestamps);
        return { isAllowed: false, retryAfterSeconds, remaining: 0 };
      }

      timestamps.push(now);
      store.set(key, timestamps);

      // Periodic cleanup: prevent unbounded Map growth under sustained unique-key traffic.
      // For production at scale, use a TTL-capable distributed store instead.
      if (store.size > 10_000) {
        for (const [storeKey, stored] of store) {
          if (stored.every((t) => t <= windowStart)) {
            store.delete(storeKey);
          }
        }
      }

      return {
        isAllowed: true,
        retryAfterSeconds: 0,
        remaining: max - timestamps.length,
      };
    },
  };
}

type DistributedRateLimiterOptions = RateLimiterOptions & {
  /** Unique per limiter. Limiters with the same name share their counts in Redis. */
  name: string;
};

type AsyncRateLimiter = {
  check: (key: string) => Promise<Result<RateLimitResult, AppError>>;
};

/**
 * Creates an async rate limiter that uses Upstash Redis when configured,
 * with an in-memory fallback for single-instance deployments and local dev.
 *
 * When `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set, requests
 * are counted in a Redis sorted set (sliding window, shared across replicas).
 * Otherwise, falls back to the in-memory implementation which does not share
 * state across multiple replicas.
 *
 * @example
 * ```ts
 * const limiter = createDistributedRateLimiter({
 *   name: "orders",
 *   max: 60,
 *   windowMs: 60_000,
 * });
 * const { isAllowed, retryAfterSeconds } = await limiter.check(clientIp);
 * if (!isAllowed) {
 *   return new Response("Too Many Requests", {
 *     status: 429,
 *     headers: { "Retry-After": String(retryAfterSeconds) },
 *   });
 * }
 * ```
 */
export function createDistributedRateLimiter({
  name,
  max,
  windowMs,
}: DistributedRateLimiterOptions): AsyncRateLimiter {
  rateLimiterOptionsSchema.parse({ max, windowMs });

  // Create the in-memory fallback instance at construction time so its
  // internal store persists across multiple check() calls on the same limiter.
  const inMemoryLimiter = createRateLimiter({ max, windowMs });

  // Warn at construction time when Upstash is not configured in production.
  // In-memory fallback does not share state across replicas — rate limits are
  // not enforced globally in a multi-instance deployment.
  if (
    env.NODE_ENV === "production" &&
    (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN)
  ) {
    console.warn(
      "[rate-limit] createDistributedRateLimiter: UPSTASH_REDIS_REST_URL is not set — " +
        "falling back to in-memory rate limiting. Rate limits are not shared across replicas.",
    );
  }

  return {
    async check(key: string): Promise<Result<RateLimitResult, AppError>> {
      const { UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN } = env;

      // Fallback to in-memory when Upstash is not configured.
      if (!UPSTASH_REDIS_REST_URL || !UPSTASH_REDIS_REST_TOKEN) {
        return ok(inMemoryLimiter.check(key));
      }

      // Upstash Redis sliding window implemented via a single pipeline call.
      // The four commands remove stale entries, record the new request, count the
      // window and refresh the key TTL. Rejected requests count too, so a client that
      // keeps retrying stays blocked until it pauses for a full window.
      const redisKey = `${name}:${key}`;
      const now = Date.now();
      const windowStart = now - windowMs;
      const expireSeconds = Math.ceil(windowMs / 1000) + 1;

      const commands = [
        ["ZREMRANGEBYSCORE", redisKey, 0, windowStart],
        ["ZADD", redisKey, now, `${now}-${crypto.randomUUID()}`],
        ["ZCOUNT", redisKey, windowStart, "+inf"],
        ["EXPIRE", redisKey, expireSeconds],
      ];

      let response: Response;
      let payload: unknown;
      try {
        response = await fetch(`${UPSTASH_REDIS_REST_URL}/pipeline`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${UPSTASH_REDIS_REST_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(commands),
          signal: AbortSignal.timeout(UPSTASH_TIMEOUT_MS),
        });
        payload = response.ok ? await response.json() : null;
      } catch {
        return err(
          new AppError(
            "Upstash is unreachable or returned invalid JSON",
            "RATE_LIMIT_UPSTREAM_ERROR",
            503,
          ),
        );
      }

      if (!response.ok) {
        return err(
          new AppError(
            `Upstash pipeline error: HTTP ${response.status}`,
            "RATE_LIMIT_UPSTREAM_ERROR",
            503,
          ),
        );
      }

      const parseResult = upstashPipelineResultSchema.safeParse(payload);
      if (!parseResult.success) {
        return err(
          new AppError(
            "Upstash pipeline returned an unexpected response shape",
            "RATE_LIMIT_UPSTREAM_ERROR",
            503,
          ),
        );
      }
      // Index 2 is the ZCOUNT result; treat a missing value as 0.
      const count = parseResult.data[2]?.result ?? 0;

      if (count > max) {
        return ok({
          isAllowed: false,
          remaining: 0,
          retryAfterSeconds: Math.ceil(windowMs / 1000),
        });
      }

      return ok({
        isAllowed: true,
        remaining: max - count,
        retryAfterSeconds: 0,
      });
    },
  };
}
