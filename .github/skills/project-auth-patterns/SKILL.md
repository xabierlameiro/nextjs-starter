---
name: project-auth-patterns
description: Where authorization and security controls go in this codebase. Use when adding authentication or access checks, or changing proxy.ts or the CSP.
---

# Authorization and security

Authentication is not installed. There is no session, `auth()` helper or `auth.ts` in the
repository. When you add an auth library, follow its current documentation and place the
checks as below.

## Where checks go

| Scope                | Place                                             |
| -------------------- | ------------------------------------------------- |
| A whole route group  | `proxy.ts`                                        |
| One page or its data | `page.tsx` (or the server-only function it calls) |
| A mutation           | Inside the Server Action                          |
| An API endpoint      | Inside the Route Handler                          |
| `layout.tsx`         | Never                                             |

- Layouts do not re-run on every navigation and do not guard the pages or actions below
  them, so they are not an authorization boundary.
- Server Actions are public POST endpoints. A check in the page that renders the form does
  not protect the action.
- `proxy.ts` excludes `api/` in its matcher, so it never protects Route Handlers.

## proxy.ts

- The file is `proxy.ts`, not `middleware.ts`. It runs on the Node.js runtime.
- Today it only rejects probes for `/.env`, `/.git` and `/wp-*` with a 403.
- `config.matcher` entries must be static string literals.

A route-group check goes before the final `NextResponse.next()`:

```ts
if (pathname.startsWith("/dashboard") && !req.cookies.has("session")) {
  return NextResponse.redirect(new URL("/", req.url));
}
```

A cookie-presence check is only an early redirect. Verify the session again where the data
is read or written. `session` is a placeholder for whatever your auth library sets.

## Security headers and CSP

- The CSP is a static header built by `buildCsp` in `lib/csp.ts` and applied through
  `headers()` in `next.config.ts`, with the other security headers. `proxy.ts` does not
  set it.
- There is no nonce and no hash. `script-src` allows `'unsafe-inline'` because Next's
  inline RSC scripts need it. Adding a nonce or hash makes browsers ignore
  `'unsafe-inline'` and breaks hydration.
- `require-trusted-types-for 'script'` is on in production. A dependency that writes to `innerHTML` or
  `script.src` at runtime will throw. The default policy in `lib/trusted-types-script.ts`
  allows only what Next.js needs; give the dependency its own policy instead of widening it.
- To allow an external origin, edit the matching directive in `lib/csp.ts` and update
  `lib/anti-fouc-script.test.ts`, which asserts on the policy.

## Shared controls

- Secrets are declared in `lib/env.ts` without the `NEXT_PUBLIC_` prefix.
- Endpoint rate limiting and bearer auth: see project-api-routes.
- Public Server Actions: `createServerActionGuard` from `lib/server-action-abuse-guard.ts`.
