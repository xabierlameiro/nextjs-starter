"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { APP_LOCALE } from "@/lib/constants";
import "@/app/globals.css";

type GlobalErrorProps = Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>;

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    // Report errors to your monitoring service here.
    // Initialize the SDK once in instrumentation.ts, then call the capture method:
    //   Sentry:    Sentry.captureException(error)
    //   Highlight: H.consumeError(error)
    //   Axiom:     log.error('Critical error', { error: error.message, digest: error.digest })
    console.error(error);
  }, [error]);

  // Apply dark mode based on the user's stored preference, including "system" mode.
  // useEffect runs after paint, so a brief flash is possible on the error page.
  // An inline <script> would not help: this page replaces the root layout on the client,
  // and scripts that React inserts there do not run.
  useEffect(() => {
    try {
      const stored = localStorage.getItem("app-store");
      if (!stored) return;
      const parsed = JSON.parse(stored) as { state?: { theme?: string } };
      const theme = parsed.state?.theme;
      const isPrefersDark = globalThis.matchMedia(
        "(prefers-color-scheme: dark)",
      ).matches;
      if (theme === "dark" || (theme === "system" && isPrefersDark)) {
        document.documentElement.classList.add("dark");
      } else if (theme === "light") {
        // Suppress system dark mode for explicit light preference.
        document.documentElement.classList.add("light");
      }
    } catch {
      // Ignore localStorage/JSON errors in critical error boundary.
    }
  }, []);

  return (
    // global-error must include html and body tags.
    // lang is read from APP_LOCALE in lib/constants.ts — update it there when changing locale.
    <html lang={APP_LOCALE}>
      <body className="flex min-h-screen flex-col items-center justify-center bg-background p-8">
        {/* <main> landmark ensures screen readers can navigate to the error content.
            tabIndex={-1} enables programmatic focus (e.g. from a skip link) even on
            non-interactive elements. id="maincontent" matches the skip-link convention
            used across all other pages in this template. */}
        <main
          className="flex flex-col items-center gap-6 text-center"
          id="maincontent"
          tabIndex={-1}
        >
          <h1 className="text-2xl font-semibold text-destructive">
            Critical error
          </h1>
          <p className="max-w-md text-sm text-muted-foreground">
            A critical error occurred. Please refresh the page or contact
            support.
          </p>
          <Button onClick={reset}>Try again</Button>
        </main>
      </body>
    </html>
  );
}
