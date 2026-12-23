# Next.js 16 starter

[![CI](https://github.com/xabierlameiro/nextjs-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/xabierlameiro/nextjs-starter/actions/workflows/ci.yml)

```bash
pnpm create next-app my-app --example "https://github.com/xabierlameiro/nextjs-starter"
```

A small Next.js 16 app with the parts I kept rebuilding: caching, security headers, validated input and a test setup that runs in CI. It also has rules that coding agents have to follow, checked by scripts instead of only written down.

![Home page of the starter](.github/assets/home.png)

## What it adds to `create-next-app`

- **Cache Components in use.** A page with `'use cache'`, a cache tag and a Server Action that shows its own write. See [`app/examples/use-cache`](app/examples/use-cache).
- **A CSP that works with static pages.** Trusted Types are enforced in production and pages stay prerendered. It allows inline scripts, and [`lib/csp.ts`](lib/csp.ts) explains why.
- **A complete form.** A Server Action with field errors, a rate limit and input that survives a failed submit, without a form library. See [`app/examples/contact-form`](app/examples/contact-form).
- **Checked boundaries.** Environment variables and request bodies go through Zod. Expected failures return a `Result` instead of throwing.
- **Rate limiting** in memory or on Upstash, with a client IP that callers cannot spoof.
- **Structured logs** with secrets redacted, including uncaught server errors.
- **Tests.** Vitest, type tests, and Playwright with axe accessibility checks.
- **Memory leak checks.** `pnpm check` looks for known leak patterns in the source, and `pnpm leak` measures the built app under load.
- **Checked against the Next.js docs.** `pnpm next:check` reads the docs bundled with the installed version and lists APIs that are misused or worth adopting. CI shows the same findings on the pull request.
- **Agent guardrails.** A Copilot hook blocks file edits that contain credentials or change the lint and TypeScript config. A pre-commit scan covers everyone else.

There is no auth, database or payments. If you need those on day one, [next-forge](https://github.com/vercel/next-forge) or [Next.js Boilerplate](https://github.com/ixartz/Next-js-Boilerplate) will save you more time.

## Quick start

You need Node.js 24.24 or later and pnpm 10.

Run the command at the top, then:

```bash
cd my-app
pnpm prepare
pnpm dev
```

`pnpm prepare` turns on the Git hooks, because `create-next-app` installs packages before it creates the repository. Installing also creates `.env.local` from `.env.example`.

You can also select **Use this template** on GitHub, clone your repository and run `pnpm install`.

When you are done with the examples, remove them:

```bash
pnpm clean:template
```

This deletes the example routes and their tests, and names the project after its folder. It does not commit or push anything. CI runs it on every pull request and then checks and builds what is left.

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

## Working with agents

[`AGENTS.md`](AGENTS.md) holds the project rules. Copilot, Claude Code and Codex read it. [`.github/skills`](.github/skills) has ten short guides for this codebase, such as how to write a Route Handler or a test. The guardrail hook in [`.github/hooks`](.github/hooks/hooks.json) runs in Copilot only.

## Status

I maintain this in my spare time. Dependabot opens dependency updates every week.

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
