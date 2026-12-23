import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { refreshSnapshot } from "./actions";
import { getSnapshot } from "./snapshot";

export const metadata: Metadata = {
  description:
    "Canonical 'use cache' example: cacheLife profile, cacheTag, and tag-based revalidation from a Server Action.",
  title: "'use cache' example",
  alternates: {
    canonical: "/examples/use-cache",
  },
};

export default async function UseCacheExamplePage() {
  const snapshot = await getSnapshot();

  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center gap-6 p-8"
      id="maincontent"
      tabIndex={-1}
    >
      <h1 className="text-4xl font-bold">{"'use cache' example"}</h1>
      <p className="max-w-prose text-center text-muted-foreground">
        {
          'The timestamp below comes from a cached function (cacheLife("minutes")). It stays frozen across reloads until the profile expires or the button invalidates it with updateTag.'
        }
      </p>
      <p>
        Generated at:{" "}
        <time className="font-mono" dateTime={snapshot.generatedAt}>
          {snapshot.generatedAt}
        </time>
      </p>
      <form action={refreshSnapshot}>
        <Button type="submit">Refresh snapshot</Button>
      </form>
    </main>
  );
}
