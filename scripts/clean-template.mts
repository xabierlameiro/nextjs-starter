/**
 * Removes the example code after you create a project from this template.
 *
 *   pnpm clean:template
 *
 * Deletes the example files and every block between `example:<name>:start` and
 * `example:<name>:end` markers, names the project after its folder, then removes
 * itself. It never commits or pushes: review the result with `git diff`.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";

export const EXAMPLE_PATHS = [
  ".github/workflows/merge-tool-updates.yml",
  "app/examples",
  "scripts/clean-template.mts",
  "scripts/clean-template.test.mts",
];

export const FILES_WITH_MARKERS = [
  ".github/workflows/ci.yml",
  "app/page.tsx",
  "tests/smoke.spec.ts",
];

export function stripExampleBlocks(content: string): string {
  const result: string[] = [];
  let openBlock: string | undefined;

  for (const line of content.split("\n")) {
    const [, name, edge] = /example:([\w-]+):(start|end)/.exec(line) ?? [];
    if (edge === "start") {
      if (openBlock) throw new Error(`"${name}" starts inside "${openBlock}"`);
      openBlock = name;
    } else if (edge === "end") {
      if (openBlock !== name) throw new Error(`Unexpected end of "${name}"`);
      openBlock = undefined;
    } else if (!openBlock) {
      result.push(line);
    }
  }

  if (openBlock) throw new Error(`"${openBlock}" is never closed`);
  return result.join("\n");
}

/** "My Shop!" becomes "my-shop" for package.json and "My Shop" for the UI. */
export function getProjectNames(folder: string) {
  const words = folder
    .normalize("NFD")
    .replaceAll(/\p{Diacritic}/gu, "")
    .match(/[a-z0-9]+/gi) ?? ["my", "app"];
  return {
    packageName: words.join("-").toLowerCase(),
    appName: words
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" "),
  };
}

export function updateManifest(content: string, name: string): string {
  const manifest = JSON.parse(content) as {
    name: string;
    scripts: Record<string, string>;
  };
  manifest.name = name;
  delete manifest.scripts["clean:template"];
  return `${JSON.stringify(manifest, null, 2)}
`;
}

export function setAppName(content: string, name: string): string {
  const pattern = /export const APP_NAME = ".*";/;
  if (!pattern.test(content)) {
    throw new Error("APP_NAME not found in lib/constants.ts");
  }
  return content.replace(pattern, `export const APP_NAME = "${name}";`);
}

function main() {
  if (!process.argv.includes("--force")) {
    const { status, stdout } = spawnSync(
      "git",
      ["status", "--porcelain", "--untracked-files=all"],
      {
        encoding: "utf8",
      },
    );
    if (status !== 0 || stdout !== "") {
      console.error(
        status === 0
          ? "Commit or stash your changes first, or pass --force to continue."
          : "Commit the project to Git first so you can undo this, or pass --force to continue.",
      );
      process.exit(1);
    }
  }

  // Work out every edit before writing, so a bad marker leaves the project untouched.
  const { appName, packageName } = getProjectNames(basename(process.cwd()));
  const edits = [
    ...FILES_WITH_MARKERS.filter((file) => existsSync(file)).map(
      (file) => [file, stripExampleBlocks(readFileSync(file, "utf8"))] as const,
    ),
    [
      "lib/constants.ts",
      setAppName(readFileSync("lib/constants.ts", "utf8"), appName),
    ] as const,
    [
      "package.json",
      updateManifest(readFileSync("package.json", "utf8"), packageName),
    ] as const,
  ];
  for (const [file, content] of edits) writeFileSync(file, content);
  for (const path of EXAMPLE_PATHS) {
    rmSync(path, { force: true, recursive: true });
  }
  // Generated route types still point at the deleted routes.
  rmSync(".next", { force: true, recursive: true });

  const prettier = join("node_modules", "prettier", "bin", "prettier.cjs");
  execFileSync(
    process.execPath,
    [prettier, "--write", "--ignore-unknown", ...edits.map(([file]) => file)],
    { stdio: "ignore" },
  );

  console.log(`Examples removed. The project is now "${appName}" (${packageName}).

Next:
  1. Edit APP_NAME and APP_DESCRIPTION in lib/constants.ts.
  2. Replace README.md, CONTRIBUTING.md, SECURITY.md and LICENSE with your own.
  3. Check the result and commit it:

     pnpm check && pnpm build
     git add --all && git commit -m "chore: remove the template examples"`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
