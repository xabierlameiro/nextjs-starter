---
name: git-commit
description: Write a conventional commit from the current changes that passes this repository's commitlint rules. Use when committing or asked for a commit message.
---

# Conventional commits

## Workflow

1. Inspect the changes: `git status --porcelain`, then `git diff --staged`
   (or `git diff` if nothing is staged).
2. Stage files by name with `git add <file>`. Do not use `git add .`.
3. Check that no secrets or unrelated files are staged.
4. Choose type, optional scope and subject from the diff.
5. Commit. If a hook fails, fix the cause and commit again.

One logical change per commit.

## Format

```text
<type>(<scope>): <subject>

<optional body, lines up to 100 characters>

<optional footer>
```

| Type       | Use for                                |
| ---------- | -------------------------------------- |
| `feat`     | New behaviour                          |
| `fix`      | Bug fix                                |
| `docs`     | Documentation only                     |
| `style`    | Formatting, no logic change            |
| `refactor` | Restructuring without behaviour change |
| `perf`     | Performance                            |
| `test`     | Adding or changing tests               |
| `build`    | Build system or dependencies           |
| `ci`       | CI configuration                       |
| `chore`    | Maintenance                            |
| `revert`   | Reverting a commit                     |

## Rules enforced by commitlint (`commitlint.config.ts`)

- The type is one of the table above.
- The subject is entirely lower case, acronyms included.
- The subject is 15 to 72 characters.
- Generic subjects such as `updates` or `wip` are rejected.
- No trailer is required, for `feat` or any other type.

Write the subject in the imperative ("add", not "added") and explain the reason in the body
when the diff does not.

```text
fix(rate-limit): read the client ip from the trusted proxy hop
```

```text
Fix login            missing type, upper case, too short
feat: Add API route  upper case in the subject
```

## Breaking changes

Add `!` after the type or scope, or a `BREAKING CHANGE:` footer after a blank line.

```text
feat(api)!: require a bearer token on the orders endpoint

BREAKING CHANGE: anonymous requests now receive 401.
```

## Multi-line messages

```bash
git commit -F - <<'MSG'
fix(env): treat empty variables as unset

Closes #123
MSG
```

## Safety

- Do not change git configuration.
- Do not use `--no-verify`.
- Do not force-push, hard reset or run other destructive commands unless explicitly asked.
- Do not amend a commit that has been pushed.

Adapted from https://github.com/github/awesome-copilot (MIT). See THIRD_PARTY_NOTICES.md.
