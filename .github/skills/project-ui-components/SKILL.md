---
name: project-ui-components
description: Conventions for components in components/, CVA variants, Button versus ButtonLink and accessibility. Use when creating or changing UI components.
---

# UI components

## What exists

| File                            | Exports                                                |
| ------------------------------- | ------------------------------------------------------ |
| `components/ui/button.tsx`      | `Button`, `buttonVariants`                             |
| `components/ui/button-link.tsx` | `ButtonLink`                                           |
| `components/ui/badge.tsx`       | `Badge`, `badgeVariants`                               |
| `components/ui/card.tsx`        | `Card` and its header, title, content and footer parts |
| `components/skip-link.tsx`      | `SkipLink`                                             |
| `components/theme-toggle.tsx`   | `ThemeToggle`                                          |
| `components/theme-provider.tsx` | `ThemeProvider`                                        |
| `lib/utils.ts`                  | `cn` (`clsx` + `tailwind-merge`)                       |

## Rules

- Named exports, kebab-case files, `type` for props, no `React.FC`.
- Extend the matching HTML attributes type and spread the rest onto the element.
- Pass any external `className` through `cn()` so callers can override classes.
- Export the CVA factory separately so other elements can reuse the styles.
- Use `ButtonLink` for navigation that looks like a button. Never nest `Button` and `Link`.
- Tailwind CSS v4 is configured in `app/globals.css`; there is no `tailwind.config`.
  Prefer the tokens defined there (`bg-muted`, `text-muted-foreground`, `bg-card`).

## A variant component

```tsx
import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const calloutVariants = cva("rounded-md border p-4 text-sm", {
  variants: {
    tone: {
      neutral: "border-border bg-muted text-foreground",
      danger: "border-destructive text-destructive",
    },
  },
  defaultVariants: { tone: "neutral" },
});

type CalloutProps = HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof calloutVariants>;

export function Callout({ tone, className, ...props }: Readonly<CalloutProps>) {
  return (
    <div className={cn(calloutVariants({ tone }), className)} {...props} />
  );
}
```

## Button and ButtonLink

```tsx
<Button isLoading={isPending} type="submit">
  Save
</Button>
<ButtonLink href="/" variant="outline">
  Go home
</ButtonLink>
```

- `variant`: `primary` (default), `secondary`, `outline`, `ghost`, `danger`.
- `size`: `sm`, `md` (default), `lg`.
- `Button` defaults to `type="button"`; pass `type="submit"` in forms.
- `isLoading` sets `aria-busy`, shows a spinner and disables the button, whatever `disabled`
  says.
- `ButtonLink` wraps `next/link`, keeps typed routes and accepts anchor attributes.
- `CardTitle` renders `h2` by default; set `as` to keep the heading order correct.

## Accessibility

- Target WCAG 2.2 AA: keyboard operable, visible `focus-visible` styles, labelled inputs.
- Mark decorative elements `aria-hidden="true"` and respect reduced motion
  (`motion-safe:` or `motion-reduce:`).
- `SkipLink` is the first child of `<body>`; pages provide
  `<main id="maincontent" tabIndex={-1}>`.

## Theme

`ThemeProvider` sets the `dark` or `light` class on `<html>` from the store, and the
`dark:` variant follows that class. See project-zustand-store.
