import { defineConfig, devices } from "@playwright/test";

const BASE_URL = process.env["PLAYWRIGHT_BASE_URL"] ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  // 1 retry in CI handles genuine flakiness without tripling runtime on real failures.
  retries: process.env["CI"] ? 1 : 0,
  // 2 parallel workers keeps CI fast without overwhelming shared runners.
  workers: process.env["CI"] ? 2 : undefined,
  reporter: [["html"], process.env["CI"] ? ["github"] : ["list"]],
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    // Only Desktop Chrome — this template requires Chrome desktop for all E2E tests.
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    // In CI the quality job builds and uploads .next/ as an artifact; the e2e job
    // downloads it before running Playwright, so we only need `pnpm start` here.
    // Locally the build runs as part of the server startup command.
    command: process.env["CI"] ? "pnpm start" : "pnpm build && pnpm start",
    url: BASE_URL,
    reuseExistingServer: !process.env["CI"],
    timeout: 120_000,
    env: {
      // SKIP_ENV_VALIDATION bypasses .default() in @t3-oss/env-nextjs, so the
      // public URL must be supplied explicitly to prevent `new URL(undefined)`.
      SKIP_ENV_VALIDATION: "true",
      NEXT_PUBLIC_APP_URL: process.env["NEXT_PUBLIC_APP_URL"] ?? BASE_URL,
    },
  },
});
