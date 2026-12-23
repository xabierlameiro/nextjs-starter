# Project rules

Next.js 16 (App Router, Cache Components, React Compiler), TypeScript strict, Tailwind CSS 4, Zod 4, Zustand, neverthrow.

This version of Next.js differs from older ones. Check `node_modules/next/dist/docs/` before using an API you are not sure about. After changing how the app uses Next.js, run `pnpm next:check` and read its findings: it always exits with 0, and a finding is advice, not an order.

## Guides

Before you change one of these, read its guide in `.github/skills/<name>/SKILL.md`:

| Change                               | Guide                      |
| ------------------------------------ | -------------------------- |
| Route Handler in `app/api/`          | `project-api-routes`       |
| Server Action or its form            | `project-server-actions`   |
| Page, layout, loading or error file  | `project-page-patterns`    |
| Authorization, `proxy.ts` or the CSP | `project-auth-patterns`    |
| Component in `components/`           | `project-ui-components`    |
| Zod schema or environment variable   | `project-zod-schemas`      |
| Zustand store                        | `project-zustand-store`    |
| Unit test                            | `project-testing-patterns` |

If the cause of a failure is unclear, read `systematic-debugging` before you change code.

## Before you finish

Run `pnpm check` and `pnpm build`. Run `pnpm test:e2e` as well if you changed a page, `proxy.ts`, `next.config.ts` or `lib/csp.ts`. Report failures as they are. The pre-commit hook only checks secrets, lint and formatting, so it does not replace them. Do not skip tests, use `--no-verify`, or loosen a rule to make a check pass.

## Next.js

- Request interception lives in `proxy.ts`. `middleware.ts` is deprecated.
- `cacheComponents` is on, so `export const runtime`, `dynamic` and `revalidate` are not allowed.
- Server Components are the default. Add `"use client"` only for event handlers, hooks or browser APIs.
- Cached data that depends on the user must take the user ID as an argument. Otherwise one user can see another user's data.
- In a Server Action, call `updateTag` when the user must see their own change. In a Route Handler, use `revalidateTag(tag, "max")`.
- Never check authorization in `layout.tsx`: layouts do not re-run on every navigation. Check it in `page.tsx`, in the action or in the handler. `proxy.ts` is only a first filter.

## Code

- Read environment variables from `@/lib/env`, not `process.env`. Add new ones to `lib/env.ts` and `.env.example`; `pnpm env:check` finds misspelled names and wrong values in `.env.local`.
- Parse all external input with Zod. Shared schemas go in `lib/schemas/`.
- Functions in `lib/` return `Result<T, AppError>` for expected failures. Unwrap it in the route or action.
- Use `type`, not `interface`. Use string unions, not `enum`. Do not use `any`.
- Name files in kebab-case. Start booleans with `is`, `has`, `can` or `should`.
- Import with `@/`. Use named exports, except where the App Router needs a default one.
- Use `ButtonLink` for links that look like buttons. Pass outside class names through `cn()`.
- Each page needs `<main id="maincontent" tabIndex={-1}>`, the target of the skip link.

## Tests

- Fix a bug by first writing a test that fails because of it.
- Test names start with "should".
- `fetch` is disabled in unit tests. Mock it with `vi.spyOn(globalThis, "fetch")`.
- Wrap variables used inside `vi.mock` factories in `vi.hoisted()`.

## Git

- Use Conventional Commits with a lower-case subject of 15 to 72 characters.
- Stage files by name and keep each pull request to one purpose.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
