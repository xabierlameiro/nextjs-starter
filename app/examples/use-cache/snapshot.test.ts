import { describe, expect, it, vi } from "vitest";
import { getSnapshot, SNAPSHOT_CACHE_TAG } from "./snapshot";

const { cacheLifeMock, cacheTagMock } = vi.hoisted(() => ({
  cacheLifeMock: vi.fn(),
  cacheTagMock: vi.fn(),
}));

vi.mock("next/cache", () => ({
  cacheLife: cacheLifeMock,
  cacheTag: cacheTagMock,
  updateTag: vi.fn(),
}));

describe("getSnapshot", () => {
  it("should return a parseable ISO-8601 instant timestamp", async () => {
    const snapshot = await getSnapshot();
    expect(new Date(snapshot.generatedAt).toISOString()).toBe(
      snapshot.generatedAt,
    );
  });

  it("should register the minutes cache profile", async () => {
    await getSnapshot();
    expect(cacheLifeMock).toHaveBeenCalledWith("minutes");
  });

  it("should tag the cache entry so updateTag can invalidate it", async () => {
    await getSnapshot();
    expect(cacheTagMock).toHaveBeenCalledWith(SNAPSHOT_CACHE_TAG);
  });
});
