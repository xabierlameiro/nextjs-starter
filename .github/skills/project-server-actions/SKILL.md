---
name: project-server-actions
description: Conventions for Server Actions, their return shape, validation, cache invalidation and useActionState forms. Use when adding or changing an actions.ts file; for app/api/ use project-api-routes.
---

# Server Actions

## Rules

- A `'use server'` file contains mutations only. Every export is a public POST endpoint,
  so reads live in a separate module with `import "server-only"`.
- Authorize inside the action. Page or `proxy.ts` checks do not protect it.
- Validate input with Zod `safeParse`; do not throw on bad user input.
- Return `ApiResponse<T>` (`types/index.ts`) to Client Components. A `neverthrow` result is
  a class instance and cannot cross the server/client boundary, so unwrap it in the action.
- After a write the user must see, call `updateTag(tag)` from `next/cache`.
  `revalidateTag(tag, "max")` serves stale data first; use it outside this case.
- Call `redirect()` outside `try` blocks, because it works by throwing.
- Rate-limit public actions with `createServerActionGuard`.

## Action

```ts
"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { createServerActionGuard } from "@/lib/server-action-abuse-guard";
import type { ApiResponse } from "@/types";

const inputSchema = z.object({ name: z.string().trim().min(1).max(100) });
const guard = createServerActionGuard({
  name: "create-item",
  max: 5,
  windowMs: 60_000,
});

export async function createItem(
  _previousState: ApiResponse<{ name: string }> | null,
  formData: FormData,
): Promise<ApiResponse<{ name: string }>> {
  const limit = await guard.check();
  if (limit.isErr()) {
    return { success: false, error: limit.error.message };
  }

  const parsed = inputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      success: false,
      error: "Check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  // Authorize, then write parsed.data here.
  updateTag("items");
  return { success: true, data: parsed.data };
}
```

## Form

Forms use `useActionState` and the native `<form>`; there is no form library.

```tsx
"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { createItem } from "./actions";

export function CreateItemForm() {
  const [state, formAction, isPending] = useActionState(createItem, null);

  return (
    <form action={formAction}>
      <label htmlFor="name">Name</label>
      <input id="name" name="name" required />
      <Button isLoading={isPending} type="submit">
        Save
      </Button>
      {state?.success === false && <p role="alert">{state.error}</p>}
    </form>
  );
}
```

React resets an uncontrolled form after its action runs. To keep what the user typed after
an error, return the submitted values with the state and pass them as `defaultValue`.
Link each message in `fieldErrors` to its input with `aria-describedby` and `aria-invalid`.

An action with no result to show can be passed straight to `<form action={...}>` from a
Server Component.

## Errors

`lib/errors.ts` provides `AppError`, `NotFoundError`, `ValidationError`, `RateLimitError`,
`ServiceUnavailableError` and `AppResult<T>`. Use them in server-side functions, then map
the failure to `ApiResponse<T>` at the action boundary.

## Testing

Mock `next/cache` and assert on the call:

```ts
const { updateTagMock } = vi.hoisted(() => ({ updateTagMock: vi.fn() }));

vi.mock("next/cache", () => ({ updateTag: updateTagMock }));
```

An action that uses the guard also needs `vi.mock("@/lib/server-action-abuse-guard", …)`,
because the guard reads request headers.
