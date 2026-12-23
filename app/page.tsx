import type { Metadata } from "next";
import { ThemeToggle } from "@/components/theme-toggle";
// example:links:start
import { ButtonLink } from "@/components/ui/button-link";
// example:links:end
import { APP_DESCRIPTION, APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  description: APP_DESCRIPTION,
  // Set per page, not in the root layout, so each page owns its canonical URL.
  alternates: { canonical: "/" },
};

const highlights = [
  {
    title: "Cache Components",
    body: "Pages are prerendered, and the parts that need the request stream in.",
  },
  {
    title: "Checked boundaries",
    body: "Environment variables are checked with Zod when the app builds and starts.",
  },
  {
    title: "Security headers",
    body: "A static CSP that keeps pages prerendered, tested in a browser.",
  },
  {
    title: "Tests that run in CI",
    body: "Vitest, type tests, and Playwright with axe accessibility checks.",
  },
];

export default function HomePage() {
  return (
    <main
      className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-10 p-8"
      id="maincontent"
      tabIndex={-1}
    >
      <div className="flex justify-end">
        <ThemeToggle />
      </div>
      <div className="space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">{APP_NAME}</h1>
        <p className="max-w-prose text-lg text-muted-foreground">
          {APP_DESCRIPTION}
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {highlights.map(({ title, body }) => (
          <li className="rounded-lg border border-border p-5" key={title}>
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{body}</p>
          </li>
        ))}
      </ul>
      {/* example:links:start */}
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/examples/use-cache">
          See the caching example
        </ButtonLink>
        <ButtonLink href="/examples/contact-form" variant="outline">
          See the form example
        </ButtonLink>
      </div>
      {/* example:links:end */}
      <p className="text-sm text-muted-foreground">
        Edit <code className="font-mono">app/page.tsx</code> to get started.
      </p>
    </main>
  );
}
