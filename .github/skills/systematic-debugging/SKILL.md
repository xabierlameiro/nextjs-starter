---
name: systematic-debugging
description: Find the root cause of a failure before changing code. Use when the cause is unclear, a test is flaky, or a first fix did not work; not for typos or obvious compile errors.
---

# Debugging

Do not write a fix until you can say: "the cause is X, because Y shows it".

1. **Reproduce it.** Use the cheapest command that fails every time, from the table below. For a
   flaky failure, repeat it and note how often it fails.
2. **Find where it starts.** Read the whole error, then follow the bad value back to its origin.
   `git log --oneline -10 <file>` shows recent changes; use `git bisect` if it used to work.
3. **Test one hypothesis at a time.** Say what you expect to see before you run it. If the result
   differs, the hypothesis is wrong: go back to step 2 instead of adjusting the fix.
4. **Write the failing test**, check that it fails for the reason you found, then fix the cause.
5. **Remove temporary logs** and run `pnpm check` and `pnpm build`.

After three failed fixes, stop. Report what you tried, what each attempt showed and what you
still do not know.

## Cheapest way to reproduce

| Failure                             | Command                                    |
| ----------------------------------- | ------------------------------------------ |
| Function, component, Route Handler  | `pnpm test <file>`                         |
| Page, navigation, headers, CSP      | `pnpm test:e2e --grep "<test name>"`       |
| Caching or prerendering             | `pnpm build && pnpm start`, not `pnpm dev` |
| Missing or wrong configuration      | `pnpm env:check`                           |
| An API that Next.js seems to ignore | `pnpm next:check`                          |
| Memory that keeps growing           | `pnpm leak:scan`, then `pnpm leak` (slow)  |

## Places that hide the cause here

- Unit tests replace `fetch` with a stub that throws, and `vitest.setup.ts` filters some
  `console.error` output.
- Tests and CI do not read `.env.local`. `SKIP_ENV_VALIDATION` turns off the checks in `lib/env.ts`, so a bad value fails later.
- The CSP and Trusted Types block scripts in the browser. Look at the browser console, not only
  at the server log.
