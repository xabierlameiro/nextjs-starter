/**
 * @vitest-environment node
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock `next/headers` to avoid Next.js runtime dependency.
vi.mock("next/headers", () => ({
  headers: vi.fn(),
}));

// Mock `server-only` so it does not throw in the test environment.
vi.mock("server-only", () => ({}));

import { headers } from "next/headers";
import { env } from "@/lib/env";
import { RateLimitError } from "@/lib/errors";
import { createServerActionGuard } from "@/lib/server-action-abuse-guard";

// RFC 5737 documentation IP addresses — safe to use in tests. // NOSONAR
const TEST_IP_A = "192.0.2.1"; // NOSONAR
const TEST_IP_B = "192.0.2.2"; // NOSONAR

function makeHeaderStore(ip = TEST_IP_A, userAgent = "TestAgent") {
  return {
    get: (name: string) => {
      if (name === "x-forwarded-for") return ip;
      if (name === "user-agent") return userAgent;
      if (name === "accept-language") return "en-US";
      return null;
    },
  };
}

describe("createServerActionGuard", () => {
  beforeEach(() => {
    vi.mocked(headers).mockReset();
    vi.spyOn(env, "TRUSTED_PROXY_HOPS", "get").mockReturnValue(1);
    vi.mocked(headers).mockResolvedValue(
      makeHeaderStore() as Awaited<ReturnType<typeof headers>>,
    );
  });

  it("should return ok(undefined) when the request is within the limit", async () => {
    const guard = createServerActionGuard({
      name: "test",
      max: 5,
      windowMs: 60_000,
    });
    const result = await guard.check();
    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap()).toBeUndefined();
  });

  it("should return err(RateLimitError) once the limit is exceeded", async () => {
    const guard = createServerActionGuard({
      name: "test",
      max: 3,
      windowMs: 60_000,
    });

    // Exhaust the quota.
    for (let i = 0; i < 3; i++) {
      const result = await guard.check();
      expect(result.isOk()).toBe(true);
    }

    // Next call exceeds the limit.
    const exceeded = await guard.check();
    expect(exceeded.isErr()).toBe(true);
    expect(exceeded._unsafeUnwrapErr()).toBeInstanceOf(RateLimitError);
  });

  it("should apply the limit per IP address", async () => {
    const guard = createServerActionGuard({
      name: "test",
      max: 2,
      windowMs: 60_000,
    });

    // Exhaust quota for IP A.
    vi.mocked(headers).mockResolvedValue(
      makeHeaderStore(TEST_IP_A) as Awaited<ReturnType<typeof headers>>,
    );
    await guard.check();
    await guard.check();
    const ipAExceeded = await guard.check();
    expect(ipAExceeded.isErr()).toBe(true);

    // IP B still has its own fresh quota.
    vi.mocked(headers).mockResolvedValue(
      makeHeaderStore(TEST_IP_B) as Awaited<ReturnType<typeof headers>>,
    );
    const ipBFirst = await guard.check();
    expect(ipBFirst.isOk()).toBe(true);
  });

  it("should not grant a new quota when the User-Agent changes", async () => {
    const guard = createServerActionGuard({
      name: "test",
      max: 1,
      windowMs: 60_000,
    });
    await guard.check();

    vi.mocked(headers).mockResolvedValue(
      makeHeaderStore(TEST_IP_A, "OtherAgent") as Awaited<
        ReturnType<typeof headers>
      >,
    );
    const result = await guard.check();
    expect(result.isErr()).toBe(true);
  });

  it("should expose retryAfterSeconds on the RateLimitError", async () => {
    const guard = createServerActionGuard({
      name: "test",
      max: 1,
      windowMs: 30_000,
    });

    await guard.check(); // consume the one allowed request

    const exceeded = await guard.check();
    expect(exceeded.isErr()).toBe(true);
    const error = exceeded._unsafeUnwrapErr() as RateLimitError;
    expect(typeof error.retryAfterSeconds).toBe("number");
    expect(error.retryAfterSeconds).toBeGreaterThan(0);
  });

  describe("with Upstash configured", () => {
    beforeEach(() => {
      vi.spyOn(env, "UPSTASH_REDIS_REST_URL", "get").mockReturnValue(
        "https://example.upstash.io",
      );
      vi.spyOn(env, "UPSTASH_REDIS_REST_TOKEN", "get").mockReturnValue(
        "test-value-for-upstash",
      );
    });

    it("should count calls in Upstash so instances share the limit", async () => {
      const fetchMock = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(
          Response.json([0, 1, 6, 1].map((result) => ({ result }))),
        );
      const guard = createServerActionGuard({
        name: "contact",
        max: 5,
        windowMs: 60_000,
      });

      const result = await guard.check();

      expect(result._unsafeUnwrapErr()).toBeInstanceOf(RateLimitError);
      expect(fetchMock.mock.calls[0]?.[1]?.body).toContain(
        `contact:${TEST_IP_A}`,
      );
    });

    it("should keep limiting in memory when Upstash fails", async () => {
      vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
      vi.spyOn(console, "warn").mockReturnValue(undefined);
      const guard = createServerActionGuard({
        name: "contact",
        max: 1,
        windowMs: 60_000,
      });

      expect((await guard.check()).isOk()).toBe(true);
      expect((await guard.check())._unsafeUnwrapErr()).toBeInstanceOf(
        RateLimitError,
      );
    });
  });
});
