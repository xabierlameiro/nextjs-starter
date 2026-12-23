import type { KnipConfig } from "knip";

const config: KnipConfig = {
  entry: [
    "app/**/{icon,apple-icon,opengraph-image}.tsx",
    "scripts/*.mts",
    "lib/**/*.test-d.ts",
    // Meant to be used by projects built on this template, so unused exports are fine.
    "components/**/*.tsx",
    "lib/*.ts",
    "types/index.ts",
  ],
  project: [
    "{app,components,lib,scripts,store,types}/**/*.{ts,tsx,mts,css}",
    "*.ts",
  ],
};

export default config;
