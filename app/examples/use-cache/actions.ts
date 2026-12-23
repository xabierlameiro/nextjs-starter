"use server";

import { updateTag } from "next/cache";
import { createServerActionGuard } from "@/lib/server-action-abuse-guard";
import { SNAPSHOT_CACHE_TAG } from "./snapshot";

// A Server Action is a public endpoint, so limit how often one caller can use it.
const guard = createServerActionGuard({
  name: "refresh-snapshot",
  max: 30,
  windowMs: 60_000,
});

/**
 * Expires every cache entry tagged in `getSnapshot`. `updateTag` gives
 * read-your-own-writes: the page this action re-renders already has the new
 * snapshot. `revalidateTag(tag, "max")` would serve the stale one first.
 */
export async function refreshSnapshot(): Promise<void> {
  if ((await guard.check()).isErr()) return;
  updateTag(SNAPSHOT_CACHE_TAG);
}
