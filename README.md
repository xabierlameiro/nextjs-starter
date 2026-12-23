# Next.js 16 starter

[![CI](https://github.com/xabierlameiro/nextjs-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/xabierlameiro/nextjs-starter/actions/workflows/ci.yml)

```bash
pnpm create next-app my-app --example "https://github.com/xabierlameiro/nextjs-starter"
```

A small Next.js 16 app for projects that do not need a login or a database on day one. Pick it if you want:

- security headers that keep your pages static, and
- scripts that check your code, and your coding agent's code, against the project rules and the Next.js docs.

If you need auth or payments now, [Next.js Boilerplate](https://github.com/ixartz/Next-js-Boilerplate) or [next-forge](https://github.com/vercel/next-forge) will save you more time.

![Home page of the starter](.github/assets/home.png)

## What it adds to `create-next-app`

**Checks**

- **Next.js docs.** `pnpm next:check` compares the project with the docs of the installed version and lists APIs that are misused or worth adopting. CI shows the findings on the pull request.
- **Memory leaks.** `pnpm leak` measures the built app under load, route by route. `pnpm check` also scans the source, but only for two known patterns.
- **Agent rules.** Lint and types enforce part of [`AGENTS.md`](AGENTS.md). In Copilot, a hook also stops file edits that contain a known credential format or change the lint and TypeScript config. It does not look at shell commands.
- **Tests.** Vitest, type tests, and Playwright with axe accessibility checks.

**Code**

- **Security headers.** Pages stay prerendered, and Trusted Types are enforced in production. The CSP allows inline scripts, and [`lib/csp.ts`](lib/csp.ts) explains why.
- **A complete form.** A Server Action with field errors, a rate limit and input that survives a failed submit, without a form library. See [`app/examples/contact-form`](app/examples/contact-form).
- **Caching.** A page with `'use cache'`, a cache tag and a Server Action that shows its own write. See [`app/examples/use-cache`](app/examples/use-cache).
- **Rate limits** per client IP, in memory or shared through Upstash. Outside Vercel, set `TRUSTED_PROXY_HOPS` first: until then all visitors share one limit.
- **Structured logs** that redact fields with names like `token` or `password`, and common credentials inside messages. Next.js also prints uncaught errors itself, without redaction.
- **Checked input.** Zod validates the environment variables and the example form. Expected failures return a `Result` instead of throwing.

`pnpm clean:template` removes the examples. CI runs it on every pull request, then checks and builds what is left.

## Quick start

You need Node.js 24.24 or later and pnpm 10.33.2 or later.

Run the command at the top, then:

```bash
cd my-app
pnpm prepare
pnpm dev
```

`pnpm prepare` turns on the Git hooks, because `create-next-app` installs packages before it creates the repository. Installing also creates `.env.local` from `.env.example`.

You can also select **Use this template** on GitHub, clone your repository and run `pnpm install`.

When you are done with the examples, stop the dev server and remove them:

```bash
pnpm clean:template
```

This deletes the example routes and their tests, and names the project after its folder. It does not commit or push anything.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fxabierlameiro%2Fnextjs-starter&env=NEXT_PUBLIC_APP_URL)

## Commands

| Command           | What it does                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------- |
| `pnpm dev`        | Start the development server                                                                |
| `pnpm check`      | Format, lint, types, dead code, unit tests and leak patterns                                |
| `pnpm build`      | Production build                                                                            |
| `pnpm test:e2e`   | Playwright tests against a production build                                                 |
| `pnpm analyze`    | Show what is in the client bundle                                                           |
| `pnpm env:check`  | Compare `.env.local` with `.env.example` and report misspelled names and wrong values       |
| `pnpm next:check` | Compare the project with the docs of the installed Next.js and list what to fix or adopt    |
| `pnpm leak`       | Build and measure memory under load, route by route. Takes a few minutes, on Linux or macOS |

Run `pnpm exec playwright install chromium` once before the end-to-end tests.

I also write three of the tools used here: [`next-leak`](https://github.com/xabierlameiro/next-leak), [`next-coverage`](https://github.com/xabierlameiro/next-coverage) and [`dotenv-codegen`](https://github.com/xabierlameiro/dotenv-codegen). All are development dependencies. To drop one, remove the package and its scripts.

## Everyday work

[`.github/skills`](.github/skills) has short guides for people and agents: how to add a page, a Route Handler, a Server Action, an environment variable or a test. [`AGENTS.md`](AGENTS.md) holds the project rules, for Copilot, Claude Code and Codex.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/), in lower case and with at least 15 characters after the type: `feat: add the about page`.

## Status

I maintain this in my spare time. Dependabot opens dependency updates every week.

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
