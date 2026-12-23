---
name: project-page-patterns
description: Structure of pages, layouts, loading, error and not-found files in app/, including cached data. Use when creating or changing any of them.
---

# Pages and layouts

## Files to copy from

| File                   | Shows                                            |
| ---------------------- | ------------------------------------------------ |
| `app/page.tsx`         | Minimal Server Component with canonical metadata |
| `app/layout.tsx`       | Fonts, metadata, viewport, `SkipLink`, providers |
| `app/loading.tsx`      | `animate-pulse` skeleton inside `<output>`       |
| `app/error.tsx`        | Route error boundary                             |
| `app/global-error.tsx` | Root error boundary                              |
| `app/not-found.tsx`    | 404 with `ButtonLink`                            |

## Rules

- Server Components by default; add `"use client"` only for state, effects or handlers.
- Every page-level file renders `<main id="maincontent" tabIndex={-1}>`, the `SkipLink`
  target. The layout does not provide `<main>`.
- No authorization in `layout.tsx`; see project-auth-patterns.
- `next.config.ts` enables `cacheComponents` and `partialPrefetching`. Route segment
  configs `runtime`, `dynamic` and `revalidate` are not allowed: cache with `'use cache'`,
  or wrap request-time data in `<Suspense>`.
- `typedRoutes` is on: `href` values must be real routes.
- The React Compiler is on; do not add `useMemo` or `useCallback` by hand.

## Page

```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "What this project does.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <main className="p-8" id="maincontent" tabIndex={-1}>
      <h1 className="text-4xl font-bold">About</h1>
    </main>
  );
}
```

The root layout applies the title template `%s | APP_NAME`. Export `viewport` separately
from `metadata`. Add public pages to `app/sitemap.ts` too.

## Cached data

Put the cached function in its own module:

```ts
import { cacheLife, cacheTag } from "next/cache";

export async function getItems(): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("items");

  return ["first", "second"];
}
```

A Server Action that must show its own write calls `updateTag("items")`. Elsewhere, such
as a Route Handler, use `revalidateTag("items", "max")`. Data that depends on the user
needs a per-user tag.

## Loading

A plain Tailwind skeleton shaped like the page it replaces:

```tsx
export default function Loading() {
  return (
    <main className="p-8" id="maincontent" tabIndex={-1}>
      <output aria-busy="true" className="w-full max-w-2xl space-y-4">
        <div className="h-9 w-2/3 rounded-md bg-muted motion-safe:animate-pulse" />
        <div className="h-4 w-full rounded-md bg-muted motion-safe:animate-pulse" />
        <span className="sr-only">Loading…</span>
      </output>
    </main>
  );
}
```

## Errors and not found

- `error.tsx` is a Client Component with props `{ error, reset }`. It logs in `useEffect`
  and shows `error.message` only when `process.env.NODE_ENV === "development"`. That
  direct read is allowed in Client Components; `@/lib/env` is server-side.
- `global-error.tsx` replaces the root layout, so it renders `<html lang={APP_LOCALE}>` and
  `<body>` and imports `@/app/globals.css` itself.
- `not-found.tsx` is a Server Component with `robots: { index: false, follow: false }`.

## Root layout

Keep `<SkipLink />` as the first child of `<body>`, the anti-FOUC script inside `<head>`
and `suppressHydrationWarning` on `<html>` (the theme class is set from the client).
