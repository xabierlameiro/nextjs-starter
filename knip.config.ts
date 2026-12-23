import type { KnipConfig } from "knip";

const config: KnipConfig = {
  entry: [
    "app/**/{icon,apple-icon,opengraph-image}.tsx",
    "scripts/*.mts",
    "lib/**/*.test-d.ts",
    // Nothing uses these once `pnpm clean:template` removes the examples.
    "lib/{rate-limit,server-action-abuse-guard}.ts",
    "types/index.ts",
  ],
  project: [
    "{app,components,lib,scripts,store,types}/**/*.{ts,tsx,mts,css}",
    "*.ts",
  ],
};

export default config;
