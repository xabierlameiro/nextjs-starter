import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");
const fakeKey = `AKIA${"ABCDEFGHIJKLMNOP"}`;
// Git sets GIT_* variables while a hook runs; they would point at this repository.
const cleanEnv = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")),
) as NodeJS.ProcessEnv;

let repo = "";

function git(...args: string[]) {
  execFileSync("git", args, { cwd: repo, env: cleanEnv });
}

function stageAndScan(file: string, content: string) {
  writeFileSync(join(repo, file), content);
  git("add", file);
  return scan();
}

function scan() {
  return spawnSync(
    process.execPath,
    [
      join(root, "node_modules/tsx/dist/cli.mjs"),
      join(root, "scripts/scan-staged.mts"),
    ],
    { cwd: repo, encoding: "utf8", env: cleanEnv },
  );
}

describe("scan-staged", () => {
  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), "scan-staged-"));
    git("init", "-q");
  });

  afterEach(() => {
    rmSync(repo, { force: true, recursive: true });
  });

  it("should reject a staged credential and name the file", () => {
    const { status, stderr } = stageAndScan("my config.ts", fakeKey);
    expect(status).toBe(1);
    expect(stderr).toContain("my config.ts");
  });

  it("should reject a credential when git is set to always use colour", () => {
    git("config", "color.ui", "always");
    expect(stageAndScan("config.ts", fakeKey).status).toBe(1);
  });

  it("should scan files and lines that look like Git syntax", () => {
    expect(stageAndScan("a.ts", `++ ${fakeKey}`).status).toBe(1);
    git("rm", "-q", "--cached", "a.ts");
    writeFileSync(join(repo, ":b.ts"), fakeKey);
    git("add", "--all", ".");
    git("rm", "-q", "--cached", "a.ts");
    expect(scan().status).toBe(1);
  });

  it("should accept ordinary changes and fake keys in tests", () => {
    expect(stageAndScan("config.ts", "export const a = 1;").status).toBe(0);
    expect(stageAndScan("config.test.ts", fakeKey).status).toBe(0);
  });
});
