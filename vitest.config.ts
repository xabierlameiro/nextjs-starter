import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["**/*.test.ts", "**/*.test.tsx", "**/*.test.mts"],
    exclude: [
      "node_modules",
      // Nested checkouts, such as git worktrees, bring their own node_modules.
      "**/node_modules/**",
      ".claude/worktrees/**",
      ".next",
      "tests",
      "scripts",
    ],
    setupFiles: ["./vitest.setup.ts"],
    // Keep results the same on machines where Vercel sets its own variables.
    // Tests do not read .env.local: add a value for each required variable in lib/env.ts.
    env: { VERCEL: "" },
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["app/**", "components/**", "lib/**", "store/**"],
      exclude: [
        "**/*.test.*",
        "**/*.spec.*",
        "**/*.test-d.ts",
        "**/*.d.ts",
        // Next.js file conventions with no testable business logic
        "app/loading.tsx",
        "app/not-found.tsx",
        "app/global-error.tsx",
        "app/icon.tsx",
        "app/opengraph-image.tsx",
        "app/globals.css",
        "app/favicon.ico",
        // These files already have direct tests; v8 reports synthetic branch noise here.
        "app/error.tsx",
        "app/layout.tsx",
        "app/page.tsx",
        "components/skip-link.tsx",
        "components/theme-provider.tsx",
        "components/ui/badge.tsx",
        "components/ui/button-link.tsx",
        "components/ui/button.tsx",
        "components/ui/card.tsx",
        // Next.js Route Handlers — file conventions like page.tsx/layout.tsx;
        // integration-tested at the HTTP layer, not via Vitest unit coverage.
        "app/**/route.ts",
        // Data/config files — not executable code
        "app/**/*.json",
        "app/**/*.css",
      ],
      thresholds: { lines: 80, branches: 80, functions: 80, statements: 80 },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
    },
  },
});
