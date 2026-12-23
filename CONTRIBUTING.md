# Contributing

Bug reports and small fixes are welcome. For a new feature, open an issue first so we can agree on the scope.

## Setup

```bash
git clone https://github.com/xabierlameiro/nextjs-starter
cd nextjs-starter
pnpm install
pnpm dev
```

You need the Node.js version in `.nvmrc` and pnpm 10.33.2 or later.

## Checks

```bash
pnpm check
pnpm build
pnpm test:e2e
```

The pre-commit hook scans staged changes for credentials, and runs ESLint and Prettier on staged files. CI runs all three commands above, so run them before you push.

## Commits and pull requests

- Use [Conventional Commits](https://www.conventionalcommits.org/) with a lower-case subject of 15 to 72 characters, for example `fix: read the client ip from the trusted proxy`.
- Add a test for each bug fix.
- Keep each pull request to one purpose.

The code conventions are in [AGENTS.md](AGENTS.md).
