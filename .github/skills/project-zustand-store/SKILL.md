---
name: project-zustand-store
description: The persisted Zustand store, how to extend and test it, and its link to the theme. Use when changing store/use-app-store.ts or client UI state.
---

# Zustand store

`store/use-app-store.ts` is the single store. It holds `theme` and `setTheme` and persists
`theme` to `localStorage` under `app-store`.

Use it for client UI state only. Server data belongs in Server Components and `'use cache'`
functions; shareable view state (filters, tabs) belongs in the URL.

## Adding state

```ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Theme } from "@/types";

type AppState = {
  isNavOpen: boolean;
  setTheme: (theme: Theme) => void;
  theme: Theme;
  toggleNav: () => void;
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      isNavOpen: false,
      theme: "system",
      setTheme: (theme) => set({ theme }),
      toggleNav: () => set((state) => ({ isNavOpen: !state.isNavOpen })),
    }),
    {
      name: "app-store",
      partialize: (state) => ({ theme: state.theme }),
    },
  ),
);
```

- Only durable preferences go in `partialize`. Transient UI state, such as `isNavOpen`,
  must not survive a reload.
- If the persisted shape changes incompatibly, set `version` and `migrate`.

## Reading

Select the slice you need, so unrelated changes do not re-render the component:

```ts
const theme = useAppStore((state) => state.theme);
```

The store is read from Client Components. The server renders the initial state, so UI that
depends on a persisted value can differ on the first client render.

## Theme wiring

Four places depend on the key `app-store` and the `state.theme` path:

- `lib/anti-fouc-script.ts` reads it before first paint.
- `app/global-error.tsx` reads it because it renders without the root layout.
- `components/theme-toggle.tsx` lets the user pick the value.
- `components/theme-provider.tsx` applies the `dark` or `light` class from the store and
  follows the OS preference when the theme is `system`.

Renaming the key or the field means updating the first two by hand.

## Testing

The store is a module singleton, so reset both storage and state:

```ts
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useAppStore } from "@/store/use-app-store";

describe("useAppStore", () => {
  beforeEach(() => {
    localStorage.clear();
    act(() => useAppStore.setState({ theme: "system" }));
  });

  it("should update the theme when setTheme is called", () => {
    const { result } = renderHook(() => useAppStore());

    act(() => result.current.setTheme("dark"));

    expect(result.current.theme).toBe("dark");
  });
});
```
