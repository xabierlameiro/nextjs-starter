import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
/**
 * @vitest-environment node
 */
import { env } from "@/lib/env";

describe("env", () => {
  it("should export the env object", () => {
    expect(env).toBeDefined();
    expect(typeof env).toBe("object");
  });

  it("should have NODE_ENV set to 'test' in the Vitest environment", () => {
    expect(env.NODE_ENV).toBe("test");
  });

  it("should default NEXT_PUBLIC_APP_URL to http://localhost:3000", () => {
    expect(env.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
  });

  it("should accept undefined for all optional server-side vars", () => {
    expect(env.UPSTASH_REDIS_REST_URL).toBeUndefined();
    expect(env.UPSTASH_REDIS_REST_TOKEN).toBeUndefined();
  });

  it("should declare every variable listed in .env.example", () => {
    const example = readFileSync(".env.example", "utf8");
    const names = [...example.matchAll(/^([A-Z0-9_]+)=/gm)].map(
      (match) => match[1],
    );
    expect(names).not.toHaveLength(0);

    const source = readFileSync("lib/env.ts", "utf8");
    expect(names.filter((name) => !source.includes(`${name}: z`))).toEqual([]);
  });
});

describe("SKIP_ENV_VALIDATION", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  async function loadWithInvalidValue(skip: string) {
    vi.resetModules();
    vi.spyOn(console, "error").mockReturnValue(undefined);
    vi.stubEnv("LOG_LEVEL", "loud");
    vi.stubEnv("SKIP_ENV_VALIDATION", skip);
    return import("@/lib/env");
  }

  it.each(["false", "0", ""])("should still validate when it is '%s'", (skip) =>
    expect(loadWithInvalidValue(skip)).rejects.toThrow(),
  );

  it.each(["true", "1"])("should skip validation when it is '%s'", (skip) =>
    expect(loadWithInvalidValue(skip)).resolves.toBeDefined(),
  );

  it("should keep the default app URL when validation is skipped", async () => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_APP_URL", undefined);
    vi.stubEnv("SKIP_ENV_VALIDATION", "true");
    const { env: skipped } = await import("@/lib/env");
    expect(skipped.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
  });
});
