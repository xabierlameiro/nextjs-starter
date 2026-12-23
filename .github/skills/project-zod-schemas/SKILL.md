---
name: project-zod-schemas
description: Where Zod schemas live, safeParse versus parse, inferred types and environment variables. Use when validating input or adding a variable to lib/env.ts.
---

# Zod schemas

The project uses Zod 4. Import with `import { z } from "zod"`.

## Where schemas live

| Schema                      | Location                         |
| --------------------------- | -------------------------------- |
| Used by one Route Handler   | Top of its `route.ts`            |
| Used by one Server Action   | Top of its `actions.ts`          |
| Shared by two or more files | `lib/schemas/<domain>.schema.ts` |
| Environment variables       | `lib/env.ts`                     |

`lib/schemas/` does not exist until the first shared schema needs it.

## safeParse or parse

- Untrusted input (request bodies, form data, third-party responses): `safeParse`, then
  return a typed error.
- Internal invariants (function options, data you built): `parse`. A thrown `ZodError` is a
  programming error, as in `createRateLimiter` and the health response.

## Types

Infer types from schemas; do not write the shape twice.

```ts
import { z } from "zod";

const taskSchema = z.object({
  id: z.string().min(1),
  metadata: z.record(z.string(), z.unknown()).optional(),
  status: z.enum(["completed", "failed", "working"]),
});

export type Task = z.infer<typeof taskSchema>;
```

- `z.record` takes a key schema and a value schema.
- Prefer top-level formats such as `z.url()`.
- Parse `unknown`; never cast input to a type before validating it.

```ts
const parsed = taskSchema.safeParse(body);
if (!parsed.success) {
  return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
}
```

## Environment variables

`lib/env.ts` uses `createEnv` from `@t3-oss/env-nextjs`. Each variable goes in two places,
the schema (`server` or `client`) and `runtimeEnv`:

```ts
server: {
  WEBHOOK_SECRET: z.string().min(32).optional().describe("Signs webhook calls"),
},
runtimeEnv: {
  WEBHOOK_SECRET: process.env["WEBHOOK_SECRET"],
},
```

- Read values as `env.WEBHOOK_SECRET`. `process.env` is not used in app code outside
  `lib/env.ts`; the exceptions are enforced in `eslint.config.ts`.
- `NEXT_PUBLIC_` values go under `client` and are visible in the browser bundle.
- Empty strings count as undefined (`emptyStringAsUndefined`).
- `.optional()` yields `string | undefined`; `.default()` always yields a value.
- Numbers need `z.coerce.number()`, since variables arrive as strings.
- Add the variable to `.env.example` too. `pnpm env:check` compares `.env.local` with it and
  reports misspelled names, which `createEnv` ignores. Mark it `# @required` or `# @optional`.
- A required variable also needs a test value in `vitest.config.ts` (`test.env`) and in the
  `env` block of `.github/workflows/ci.yml`, because neither reads `.env.local`. Set the real
  value where you deploy.
- `SKIP_ENV_VALIDATION=true` skips validation, including defaults and coercion.

## server-only

Add `import "server-only"` to modules that hold server logic or secrets. Do not add it to a
schema that a Client Component also imports.
