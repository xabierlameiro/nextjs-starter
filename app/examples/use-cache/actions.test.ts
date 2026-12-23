import { beforeEach, describe, expect, it, vi } from "vitest";
import { err, ok, RateLimitError } from "@/lib/errors";
import { refreshSnapshot } from "./actions";
import { SNAPSHOT_CACHE_TAG } from "./snapshot";

const { checkMock, updateTagMock } = vi.hoisted(() => ({
  checkMock: vi.fn(),
  updateTagMock: vi.fn(),
}));

vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  updateTag: updateTagMock,
}));

vi.mock("@/lib/server-action-abuse-guard", () => ({
  createServerActionGuard: () => ({ check: checkMock }),
}));

describe("refreshSnapshot", () => {
  beforeEach(() => {
    updateTagMock.mockClear();
    checkMock.mockResolvedValue(ok(undefined));
  });

  it("should not touch the cache when the caller is over the limit", async () => {
    checkMock.mockResolvedValue(err(new RateLimitError(60)));
    await refreshSnapshot();
    expect(updateTagMock).not.toHaveBeenCalled();
  });

  it("should invalidate the snapshot cache tag", async () => {
    await refreshSnapshot();
    expect(updateTagMock).toHaveBeenCalledExactlyOnceWith(SNAPSHOT_CACHE_TAG);
  });

  it("should resolve without a return value (form action contract)", async () => {
    await expect(refreshSnapshot()).resolves.toBeUndefined();
  });
});
