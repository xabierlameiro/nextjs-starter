/**
 * setup-env.mts
 *
 * Creates .env.local from .env.example.
 * Runs before `pnpm dev` and not on install, because .env.local also applies to
 * production builds and wins over .env.production.
 *
 * Safe guards:
 *   - Skips in CI environments (CI=true)
 *   - Skips if .env.local already exists (never overwrites)
 *   - Skips if .env.example is missing (stripped clones)
 */
import { existsSync, copyFileSync } from "node:fs";

if (process.env["CI"]) {
  console.log("CI detected — skipping .env.local setup.");
  process.exit(0);
}

const target = ".env.local";
if (existsSync(target)) {
  console.log(".env.local already exists — skipping setup.");
  process.exit(0);
}

if (!existsSync(".env.example")) {
  console.log(".env.example not found — skipping setup.");
  process.exit(0);
}

copyFileSync(".env.example", target);
console.log("✓ .env.local created from .env.example.");
