import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";

const execFileAsync = promisify(execFile);
const CURRENT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(CURRENT_DIR, "..");
const TSX = join(PROJECT_ROOT, "node_modules", ".bin", "tsx");
const SOURCE_SCRIPT = join(CURRENT_DIR, "setup-env.mts");

const createdTempDirs: string[] = [];

function createTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "setup-env-test-"));
  createdTempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of createdTempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("setup-env", () => {
  it("should skip setup when CI=true", async () => {
    const cwd = createTempDir();
    writeFileSync(join(cwd, ".env.example"), "APP_NAME=test\n");

    const { stdout } = await execFileAsync(TSX, [SOURCE_SCRIPT], {
      cwd,
      env: { ...process.env, CI: "true" },
    });

    expect(stdout).toContain("CI detected");
    expect(existsSync(join(cwd, ".env.local"))).toBe(false);
  });

  it("should skip setup when .env.local already exists", async () => {
    const cwd = createTempDir();
    writeFileSync(join(cwd, ".env.example"), "APP_NAME=test\n");
    writeFileSync(join(cwd, ".env.local"), "APP_NAME=existing\n");

    const { stdout } = await execFileAsync(TSX, [SOURCE_SCRIPT], {
      cwd,
      env: { ...process.env, CI: undefined },
    });

    expect(stdout).toContain("already exists");
    expect(existsSync(join(cwd, ".env.local"))).toBe(true);
  });

  it("should skip setup when .env.example is missing", async () => {
    const cwd = createTempDir();

    const { stdout } = await execFileAsync(TSX, [SOURCE_SCRIPT], {
      cwd,
      env: { ...process.env, CI: undefined },
    });

    expect(stdout).toContain(".env.example not found");
    expect(existsSync(join(cwd, ".env.local"))).toBe(false);
  });

  it("should create .env.local from .env.example when neither CI nor target exist", async () => {
    const cwd = createTempDir();
    writeFileSync(join(cwd, ".env.example"), "APP_NAME=test\n");

    const { stdout } = await execFileAsync(TSX, [SOURCE_SCRIPT], {
      cwd,
      env: { ...process.env, CI: undefined },
    });

    expect(stdout).toContain(".env.local created");
    expect(existsSync(join(cwd, ".env.local"))).toBe(true);
  });
});
