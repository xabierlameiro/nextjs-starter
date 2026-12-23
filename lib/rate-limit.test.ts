/**
 * @vitest-environment node
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockedEnv = vi.hoisted(() => ({
  UPSTASH_REDIS_REST_URL: undefined as string | undefined,
  UPSTASH_REDIS_REST_TOKEN: undefined as string | undefined,
}));

vi.mock("@/lib/env", () => ({
  env: mockedEnv,
}));

import { createDistributedRateLimiter, createRateLimiter } from "./rate-limit";

afterEach(() => {
  mockedEnv.UPSTASH_REDIS_REST_URL = undefined;
  mockedEnv.UPSTASH_REDIS_REST_TOKEN = undefined;
  vi.restoreAllMocks();
});

describe("createRateLimiter", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should allow requests under the limit", () => {
    const limiter = createRateLimiter({ max: 3, windowMs: 60_000 });

    expect(limiter.check("ip1").isAllowed).toBe(true);
    expect(limiter.check("ip1").isAllowed).toBe(true);
    expect(limiter.check("ip1").isAllowed).toBe(true);
  });

  it("should block requests once the limit is exceeded", () => {
    const limiter = createRateLimiter({ max: 2, windowMs: 60_000 });

    limiter.check("ip1");
    limiter.check("ip1");

    const result = limiter.check("ip1");

    expect(result.isAllowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it("should return a positive retryAfterSeconds when rate-limited", () => {
    const limiter = createRateLimiter({ max: 1, windowMs: 60_000 });

    limiter.check("ip1");
    const result = limiter.check("ip1");

    expect(result.retryAfterSeconds).toBeGreaterThan(0);
    expect(result.retryAfterSeconds).toBeLessThanOrEqual(60);
  });

  it("should return retryAfterSeconds of 0 when the request is allowed", () => {
    const limiter = createRateLimiter({ max: 5, windowMs: 60_000 });

    expect(limiter.check("ip1").retryAfterSeconds).toBe(0);
  });

  it("should allow requests again after the window expires", () => {
    const limiter = createRateLimiter({ max: 2, windowMs: 60_000 });

    limiter.check("ip1");
    limiter.check("ip1");
    expect(limiter.check("ip1").isAllowed).toBe(false);

    vi.advanceTimersByTime(61_000);

    expect(limiter.check("ip1").isAllowed).toBe(true);
  });

  it("should track different keys independently", () => {
    const limiter = createRateLimiter({ max: 2, windowMs: 60_000 });

    limiter.check("ip1");
    limiter.check("ip1");
    expect(limiter.check("ip1").isAllowed).toBe(false);

    // A different key should not be affected by ip1's limit.
    expect(limiter.check("ip2").isAllowed).toBe(true);
  });

  it("should decrement the remaining count with each request", () => {
    const limiter = createRateLimiter({ max: 3, windowMs: 60_000 });

    expect(limiter.check("ip1").remaining).toBe(2);
    expect(limiter.check("ip1").remaining).toBe(1);
    expect(limiter.check("ip1").remaining).toBe(0);
  });

  it("should use current time as retryAfterSeconds base when the timestamps array is empty (max of 0)", () => {
    // With max=0, every request is immediately rate-limited and timestamps is [].
    // timestamps.at(0) returns undefined, so the `?? now` fallback is taken.
    const limiter = createRateLimiter({ max: 0, windowMs: 30_000 });

    const result = limiter.check("ip1");

    expect(result.isAllowed).toBe(false);
    expect(result.retryAfterSeconds).toBe(30);
    expect(result.remaining).toBe(0);
  });

  it("should throw when max is negative", () => {
    expect(() => createRateLimiter({ max: -1, windowMs: 60_000 })).toThrow();
  });

  it("should throw when windowMs is zero", () => {
    expect(() => createRateLimiter({ max: 5, windowMs: 0 })).toThrow();
  });

  it("should delete fully-expired entries when the store exceeds 10,000 unique keys", () => {
    const limiter = createRateLimiter({ max: 10, windowMs: 1_000 });

    // Populate the store with 10,001 unique keys. The 10,001st insertion triggers
    // the cleanup branch (store.size > 10_000), but timestamps are still fresh so
    // nothing is deleted on this first pass.
    for (let index = 0; index <= 10_000; index++) {
      limiter.check(`key-${index}`);
    }

    // Advance past the window so every existing entry is fully expired.
    vi.advanceTimersByTime(2_000);

    // A new unique key re-triggers the cleanup. All prior entries now have only
    // expired timestamps (stored.every returns true), so store.delete runs for each.
    const result = limiter.check("cleanup-trigger");

    // The cleanup-trigger key is brand new, so it should be allowed.
    expect(result.isAllowed).toBe(true);
  });
});

describe("createDistributedRateLimiter (in-memory fallback — no Upstash env vars)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should allow requests under the limit via async check", async () => {
    const limiter = createDistributedRateLimiter({
      name: "test",
      max: 3,
      windowMs: 60_000,
    });

    expect((await limiter.check("ip1"))._unsafeUnwrap().isAllowed).toBe(true);
    expect((await limiter.check("ip1"))._unsafeUnwrap().isAllowed).toBe(true);
    expect((await limiter.check("ip1"))._unsafeUnwrap().isAllowed).toBe(true);
  });

  it("should block requests once the limit is exceeded", async () => {
    const limiter = createDistributedRateLimiter({
      name: "test",
      max: 2,
      windowMs: 60_000,
    });

    await limiter.check("ip1");
    await limiter.check("ip1");

    const result = (await limiter.check("ip1"))._unsafeUnwrap();

    expect(result.isAllowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it("should return remaining count with each async request", async () => {
    const limiter = createDistributedRateLimiter({
      name: "test",
      max: 3,
      windowMs: 60_000,
    });

    expect((await limiter.check("ip1"))._unsafeUnwrap().remaining).toBe(2);
    expect((await limiter.check("ip1"))._unsafeUnwrap().remaining).toBe(1);
    expect((await limiter.check("ip1"))._unsafeUnwrap().remaining).toBe(0);
  });
});

describe("createDistributedRateLimiter (Upstash branch)", () => {
  // allow-secret-scan: test fixture values — not real credentials
  beforeEach(() => {
    mockedEnv.UPSTASH_REDIS_REST_URL = "https://upstash.example.com";
    mockedEnv.UPSTASH_REDIS_REST_TOKEN = "upstash-test-token";
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should call Upstash pipeline and allow requests when count is within max", async () => {
    const now = Date.now();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(
          JSON.stringify([
            { result: 0 },
            { result: 1 },
            { result: 2 },
            { result: 1 },
          ]),
          { status: 200 },
        ),
      );

    const limiter = createDistributedRateLimiter({
      name: "test",
      max: 3,
      windowMs: 60_000,
    });
    const result = await limiter.check("203.0.113.10");

    expect(result._unsafeUnwrap()).toEqual({
      isAllowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, requestInit] = fetchMock.mock.calls.at(0) as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://upstash.example.com/pipeline");
    expect(requestInit.method).toBe("POST");
    expect(requestInit.headers).toEqual({
      Authorization: "Bearer upstash-test-token",
      "Content-Type": "application/json",
    });

    if (typeof requestInit.body !== "string") {
      throw new TypeError("Expected Upstash request body to be a string");
    }

    const commands = JSON.parse(requestInit.body) as unknown[][];
    expect(commands).toEqual([
      ["ZREMRANGEBYSCORE", "test:203.0.113.10", 0, now - 60_000],
      ["ZADD", "test:203.0.113.10", now, expect.any(String)],
      ["ZCOUNT", "test:203.0.113.10", now - 60_000, "+inf"],
      ["EXPIRE", "test:203.0.113.10", 61],
    ]);
    expect(String(commands[1]?.[3])).toMatch(new RegExp(`^${now}-`));
  });

  it("should block requests when Upstash count exceeds max", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify([
          { result: 0 },
          { result: 1 },
          { result: 4 },
          { result: 1 },
        ]),
        { status: 200 },
      ),
    );

    const limiter = createDistributedRateLimiter({
      name: "test",
      max: 3,
      windowMs: 60_000,
    });
    const result = await limiter.check("203.0.113.11");

    expect(result._unsafeUnwrap()).toEqual({
      isAllowed: false,
      remaining: 0,
      retryAfterSeconds: 60,
    });
  });

  it("should treat a missing ZCOUNT result as 0", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify([{ result: 0 }, { result: 1 }]), {
        status: 200,
      }),
    );

    const limiter = createDistributedRateLimiter({
      name: "test",
      max: 5,
      windowMs: 60_000,
    });
    const result = await limiter.check("203.0.113.12");

    expect(result._unsafeUnwrap()).toEqual({
      isAllowed: true,
      remaining: 5,
      retryAfterSeconds: 0,
    });
  });

  it("should return an err Result when Upstash pipeline returns a non-OK response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("upstash error", { status: 503 }),
    );

    const limiter = createDistributedRateLimiter({
      name: "test",
      max: 5,
      windowMs: 60_000,
    });
    const result = await limiter.check("203.0.113.13");

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().message).toContain(
      "Upstash pipeline error: HTTP 503",
    );
  });

  it("should return an err Result when Upstash cannot be reached", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("offline"));

    const limiter = createDistributedRateLimiter({
      name: "test",
      max: 5,
      windowMs: 60_000,
    });
    const result = await limiter.check("203.0.113.14");

    expect(result._unsafeUnwrapErr().statusCode).toBe(503);
  });
});
