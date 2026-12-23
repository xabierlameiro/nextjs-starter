import path from "node:path";
import { defineConfig } from "vitest/config";

/**
 * Dedicated Vitest config for type-level tests (*.test-d.ts).
 *
 * Keeping typecheck.enabled isolated here means the main `pnpm test` run never
 * prints the "experimental feature" warning.  Type tests are still executed in
 * CI via `pnpm test:types`.
 */
export default defineConfig({
  test: {
    typecheck: {
      enabled: true,
    },
    include: ["**/*.test-d.ts"],
    exclude: ["**/node_modules/**", "**/.next/**", "scripts/**"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
    },
  },
});
