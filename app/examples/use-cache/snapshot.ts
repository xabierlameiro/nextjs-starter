import { cacheLife, cacheTag } from "next/cache";

export const SNAPSHOT_CACHE_TAG = "example-snapshot";

type Snapshot = {
  generatedAt: string;
};

/**
 * Canonical `'use cache'` pattern for this template: the directive first, then
 * `cacheLife()` to pick the revalidation profile and `cacheTag()` so mutations
 * can invalidate this entry with `updateTag(SNAPSHOT_CACHE_TAG)`.
 *
 * Cache security: this snapshot is identical for every visitor, so a shared
 * tag is safe. Any cached data derived from the user's identity MUST scope its
 * entries with cacheTag(`user-${userId}`) — an unscoped user-specific cache is
 * a data-privacy vulnerability.
 */
export async function getSnapshot(): Promise<Snapshot> {
  "use cache";
  cacheLife("minutes");
  cacheTag(SNAPSHOT_CACHE_TAG);

  return { generatedAt: new Date().toISOString() };
}
