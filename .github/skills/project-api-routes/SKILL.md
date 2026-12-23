---
name: project-api-routes
description: Conventions for Route Handlers in app/api/ (bearer auth, rate limiting, client IP, Zod validation, caching). Use when creating or changing an endpoint; for Server Actions use project-server-actions.
---

# Route Handlers

`app/api/health/route.ts` is the only handler in the repository: a probe that calls
`connection()` and is deliberately not rate limited.

## Rules

- Authenticated endpoints check the token first, then the rate limit, then the body, so
  anonymous traffic cannot use up the quota of valid clients.
- Public endpoints apply the rate limit first. Do not rate limit health probes.
- Take the client IP from `resolveRequestIp` (`lib/ip.ts`). Never split `x-forwarded-for`
  yourself: the left-most entry is whatever the client sent.
- Validate input with `safeParse`. Never return raw error messages or Zod issues to callers.
- `cacheComponents: true` is on, so `export const runtime`, `dynamic` and `revalidate`
  are not allowed. A `GET` that reads nothing from the request but must run per request
  calls `await connection()` from `next/server`.
- To invalidate cached data from a handler, call `revalidateTag(tag, "max")`
  (stale-while-revalidate). `updateTag` is for Server Actions only.
- `proxy.ts` excludes `api/`, so each handler does its own protection.

## Client IP

`resolveRequestIp(request)` returns a validated IP or `"unknown"`:

- On Vercel (`env.VERCEL`) it reads `x-vercel-forwarded-for`, which the platform overwrites.
- Elsewhere it reads `x-forwarded-for` counted from the right by `TRUSTED_PROXY_HOPS`.
- With `TRUSTED_PROXY_HOPS=0` (the default) proxy headers are ignored, so callers share the
  `"unknown"` bucket. Set the hop count when you deploy behind a proxy.

Code that only has `await headers()` uses `resolveClientIp(headerStore)`.

## Rate limiting (`lib/rate-limit.ts`)

| Factory                        | `check(key)` returns                  | Store                                        |
| ------------------------------ | ------------------------------------- | -------------------------------------------- |
| `createRateLimiter`            | `RateLimitResult` (sync)              | Process memory                               |
| `createDistributedRateLimiter` | `Promise<Result<RateLimitResult, …>>` | Upstash when configured, else process memory |

Create the limiter at module level, one per route.

```ts
import { NextResponse } from "next/server";
import { resolveRequestIp } from "@/lib/ip";
import { createRateLimiter } from "@/lib/rate-limit";

const limiter = createRateLimiter({ max: 60, windowMs: 60_000 });

export function GET(request: Request): Response {
  const { isAllowed, retryAfterSeconds } = limiter.check(
    resolveRequestIp(request),
  );
  if (!isAllowed) {
    return new Response("Too Many Requests", {
      status: 429,
      headers: { "Retry-After": String(retryAfterSeconds) },
    });
  }

  return NextResponse.json({ status: "ok" });
}
```

The distributed limiter returns a `neverthrow` result. Fail closed when it errors, and
give each limiter its own `name`, because limiters with the same name share a Redis counter:

```ts
const limiter = createDistributedRateLimiter({
  name: "orders",
  max: 60,
  windowMs: 60_000,
});

const limit = await limiter.check(resolveRequestIp(request));
if (limit.isErr()) {
  return NextResponse.json(
    { error: "Service temporarily unavailable" },
    { status: 503 },
  );
}
if (!limit.value.isAllowed) {
  // 429 with Retry-After: String(limit.value.retryAfterSeconds)
}
```

## Bearer auth

Declare the secret in `lib/env.ts`, `API_TOKEN` here. Deny when it is unset. Compare byte lengths before `timingSafeEqual`, which
throws on a length mismatch (a multi-byte header can match in string length only).

```ts
function hasValidToken(request: Request): boolean {
  if (!env.API_TOKEN) return false;
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.API_TOKEN}`);
  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}
```

## Body parsing

```ts
// request.json() throws on malformed input
const body: unknown = await request.json().catch(() => null);
const parsed = bodySchema.safeParse(body);
if (!parsed.success) {
  return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
}
```

Shared schemas go in `lib/schemas/`; see project-zod-schemas.
