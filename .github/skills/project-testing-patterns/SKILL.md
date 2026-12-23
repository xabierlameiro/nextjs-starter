---
name: project-testing-patterns
description: How Vitest and Testing Library tests are written here, including the global setup and mocking patterns. Use when writing or fixing unit tests.
---

# Testing

## Layout and commands

- Tests sit next to the file they cover: `*.test.ts(x)`; type tests are `*.test-d.ts`.
- Test names start with "should …".
- `pnpm test`, `pnpm test:types`, `pnpm test:scripts` (for `scripts/`), `pnpm test:coverage`
  (80% thresholds). Playwright specs in `tests/` run with `pnpm test:e2e`.
- The default environment is jsdom. Server code can add a `@vitest-environment node`
  docblock, as `lib/rate-limit.test.ts` does.

## What `vitest.setup.ts` already does

- Replaces `fetch` with a stub that throws.
- Mocks `server-only`.
- Runs `cleanup` and `vi.restoreAllMocks()` after each test.
- Filters some expected `console.error` output.

Because spies are restored after every test, create them in `beforeEach` or in the test:

```ts
beforeEach(() => {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(JSON.stringify({ ok: true }), { status: 200 }),
  );
});
```

## Module mocks

`vi.mock` is hoisted above imports, so anything its factory reads must come from
`vi.hoisted`. See `lib/rate-limit.test.ts`.

```ts
const { checkMock, envMock } = vi.hoisted(() => ({
  checkMock: vi.fn(),
  envMock: { API_TOKEN: "test-token", TRUSTED_PROXY_HOPS: 0 },
}));

vi.mock("@/lib/env", () => ({ env: envMock }));
vi.mock("@/lib/rate-limit", () => ({
  createDistributedRateLimiter: () => ({ check: checkMock }),
}));

import { POST } from "./route";
```

The distributed limiter returns a result, so mock it with
`checkMock.mockResolvedValue(ok({ isAllowed: true, remaining: 59, retryAfterSeconds: 0 }))`.

## Route Handlers

Call the exported function with a `Request`; no server is needed.

```ts
it("should return HTTP 200", () => {
  const response = GET(new Request("http://localhost/api/orders"));
  expect(response.status).toBe(200);
});
```

A handler that calls `connection()` needs `next/server` partially mocked.

## Components

Query by role and accessible name.

```tsx
it("should call reset when the button is clicked", () => {
  const reset = vi.fn();
  render(<ErrorPage error={new Error("oops")} reset={reset} />);

  fireEvent.click(screen.getByRole("button", { name: /try again/i }));

  expect(reset).toHaveBeenCalledOnce();
});
```

- Async Server Component: `render(await Page())`.
- Root layout: `renderToStaticMarkup` (`app/layout.test.tsx`).

## Other patterns

| Need                | Use                                           | Example                              |
| ------------------- | --------------------------------------------- | ------------------------------------ |
| Environment branch  | `vi.stubEnv`, then `vi.unstubAllEnvs()`       | `app/error.test.tsx`                 |
| Missing browser API | `vi.stubGlobal`, then `vi.unstubAllGlobals()` | `components/theme-provider.test.tsx` |
| Time windows        | `vi.useFakeTimers`, `vi.advanceTimersByTime`  | `lib/rate-limit.test.ts`             |
| Table of cases      | `it.each`                                     | `lib/env.test.ts`                    |
| Zustand store       | `renderHook` + `act`                          | see project-zustand-store            |

`restoreAllMocks` does not undo `stubEnv` or `stubGlobal`, so unstub them yourself.

## Working rules

- A bug fix starts with a failing test that reproduces it.
- Cover at least one success and one failure path.
- Do not skip or delete tests to get a passing run.
