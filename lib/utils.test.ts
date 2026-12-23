/**
 * @vitest-environment node
 */
import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cn, formatCurrency, sleep, truncate } from "@/lib/utils";

describe("cn", () => {
  it("should merge class names", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });

  it("should resolve tailwind conflicts — last class wins", () => {
    expect(cn("p-4", "p-8")).toBe("p-8");
  });

  it("should ignore falsy values", () => {
    expect(cn("foo", false, null, undefined, "bar")).toBe("foo bar");
  });

  it("should support conditional classes", () => {
    const isActive = true;
    const isDisabled = false;
    expect(cn("base", isActive && "active", isDisabled && "disabled")).toBe(
      "base active",
    );
  });
});

describe("formatCurrency", () => {
  it("should format a number as USD by default", () => {
    const result = formatCurrency(1234.56);
    expect(result).toBe("$1,234.56");
  });

  it("should format with a different currency", () => {
    const result = formatCurrency(99.99, "EUR", "de-DE");
    expect(result).toContain("99,99");
    expect(result).toContain("€");
  });

  it("should format zero correctly", () => {
    expect(formatCurrency(0)).toBe("$0.00");
  });
});

describe("sleep", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should resolve after the specified milliseconds", async () => {
    const promise = sleep(1000);

    vi.advanceTimersByTime(1000);

    await expect(promise).resolves.toBeUndefined();
  });

  it("should not resolve before the specified time", async () => {
    let isResolved = false;
    const promise = sleep(500).then(() => {
      isResolved = true;
    });

    vi.advanceTimersByTime(499);
    await Promise.resolve(); // flush microtasks

    expect(isResolved).toBe(false);

    vi.advanceTimersByTime(1);
    await promise;

    expect(isResolved).toBe(true);
  });
});
describe("truncate", () => {
  it("should return the original string when within max length", () => {
    expect(truncate("hello", 10)).toBe("hello");
  });

  it("should truncate and append ellipsis when over max length", () => {
    const result = truncate("hello world", 8);
    expect(result).toHaveLength(8);
    expect(result.endsWith("…")).toBe(true);
  });

  it("should return the original string when exactly at max length", () => {
    expect(truncate("hello", 5)).toBe("hello");
  });

  it("should handle empty strings", () => {
    expect(truncate("", 5)).toBe("");
  });

  // Property-based: length invariant holds for any input
  it("should never exceed maxLength characters for any string and positive integer", () => {
    fc.assert(
      fc.property(
        fc.string(),
        fc.integer({ min: 1, max: 200 }),
        (str, maxLength) => {
          expect(truncate(str, maxLength).length).toBeLessThanOrEqual(
            maxLength,
          );
        },
      ),
    );
  });

  // Property-based: strings at or below maxLength pass through unchanged
  it("should return the original string unchanged when it fits within maxLength", () => {
    fc.assert(
      fc.property(fc.string(), (str) => {
        expect(truncate(str, str.length)).toBe(str);
      }),
    );
  });
});
