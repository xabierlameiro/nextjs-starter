import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  EXAMPLE_PATHS,
  FILES_WITH_MARKERS,
  getProjectNames,
  setAppName,
  stripExampleBlocks,
  updateManifest,
} from "./clean-template.mjs";

const root = join(import.meta.dirname, "..");

describe("stripExampleBlocks", () => {
  it("should remove marked blocks and keep everything else", () => {
    const content = "a\n// example:x:start\nb\n// example:x:end\nc";
    expect(stripExampleBlocks(content)).toBe("a\nc");
  });

  it("should fail when a block is not closed", () => {
    expect(() => stripExampleBlocks("# example:x:start\na")).toThrow(
      "never closed",
    );
  });

  it("should fail when the markers do not match", () => {
    expect(() =>
      stripExampleBlocks("# example:x:start\n# example:y:end"),
    ).toThrow('Unexpected end of "y"');
  });
});

describe("project name", () => {
  it.each([
    ["my-shop", "my-shop", "My Shop"],
    ["My Shop!", "my-shop", "My Shop"],
    ["_web.app", "web-app", "Web App"],
    ["Mi Tienda ñandú", "mi-tienda-nandu", "Mi Tienda Nandu"],
    ["...", "my-app", "My App"],
  ])("should derive names from the folder %s", (folder, packageName, appName) =>
    expect(getProjectNames(folder)).toEqual({ packageName, appName }),
  );

  it("should set the package name and drop its own script", () => {
    const manifest = JSON.stringify({
      name: "old",
      scripts: { "clean:template": "x", dev: "next dev" },
    });
    expect(JSON.parse(updateManifest(manifest, "my-shop"))).toEqual({
      name: "my-shop",
      scripts: { dev: "next dev" },
    });
  });

  it("should replace the name in the real constants file", () => {
    const content = readFileSync(join(root, "lib/constants.ts"), "utf8");
    expect(setAppName(content, "My Shop")).toContain(
      'export const APP_NAME = "My Shop";',
    );
    expect(() => setAppName("", "My Shop")).toThrow("APP_NAME not found");
  });
});

describe("guides", () => {
  it("should not mention files that this script deletes", () => {
    const guides = readdirSync(join(root, ".github/skills"), {
      recursive: true,
      encoding: "utf8",
    })
      .filter((file) => file.endsWith(".md"))
      .map((file) => join(root, ".github/skills", file));
    expect(guides).not.toHaveLength(0);

    for (const guide of [...guides, join(root, "AGENTS.md")]) {
      const content = readFileSync(guide, "utf8");
      const mentions = EXAMPLE_PATHS.filter((path) => content.includes(path));
      expect(mentions, guide).toEqual([]);
    }
  });
});

describe("uncommitted work", () => {
  it("should stop when Git hides an untracked file", () => {
    const cwd = mkdtempSync(join(tmpdir(), "clean-template-"));
    // Git sets GIT_* variables while a hook runs; they would point at this repository.
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")),
    ) as NodeJS.ProcessEnv;
    try {
      spawnSync("git", ["init", "-q"], { cwd, env });
      spawnSync("git", ["config", "status.showUntrackedFiles", "no"], {
        cwd,
        env,
      });
      writeFileSync(join(cwd, "mine.txt"), "work in progress");
      const { status, stderr } = spawnSync(
        process.execPath,
        [
          join(root, "node_modules/tsx/dist/cli.mjs"),
          join(root, "scripts/clean-template.mts"),
        ],
        { cwd, encoding: "utf8", env },
      );
      expect(status).toBe(1);
      expect(stderr).toContain("Commit or stash");
    } finally {
      rmSync(cwd, { force: true, recursive: true });
    }
  });
});

describe("template files", () => {
  it.each(EXAMPLE_PATHS)("should list an existing path: %s", (path) => {
    expect(existsSync(join(root, path))).toBe(true);
  });

  it.each(FILES_WITH_MARKERS)("should have valid markers in %s", (file) => {
    const content = readFileSync(join(root, file), "utf8");
    expect(stripExampleBlocks(content)).not.toBe(content);
  });
});
