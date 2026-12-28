import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getDenyReason } from "./agent-guard.mjs";

const fakeKey = `AKIA${"1234567890ABCDEF"}`;

describe("agent-guard", () => {
  it("should deny a write that contains a credential", () => {
    const toolArgs = { path: "lib/a.ts", file_text: `const k = "${fakeKey}"` };
    expect(getDenyReason({ toolName: "create", toolArgs })).toContain("AWS");
  });

  it("should read arguments sent as a JSON string", () => {
    const toolArgs = JSON.stringify({ path: "lib/a.ts", new_str: fakeKey });
    expect(getDenyReason({ toolName: "edit", toolArgs })).toContain("AWS");
  });

  it("should check every edit in a multi-edit call", () => {
    const tool_input = {
      file_path: "lib/a.ts",
      edits: [{ new_string: "ok" }, { new_string: fakeKey }],
    };
    expect(getDenyReason({ tool_name: "MultiEdit", tool_input })).toBeTruthy();
  });

  it("should deny edits to protected configuration", () => {
    const toolArgs = { path: "/repo/eslint.config.ts", new_str: "export {}" };
    const payload = { toolName: "edit", toolArgs };
    expect(getDenyReason(payload)).toContain("eslint.config.ts is protected");
    expect(getDenyReason(payload, { canEditConfig: true })).toBeUndefined();
  });

  it.each([
    ".github/workflows/ci.yml",
    ".husky/commit-msg",
    ".husky/pre-commit",
    "ESLint.config.ts",
    "knip.config.ts",
    "playwright.config.ts",
    "scripts/scan-staged.mts",
    "scripts/secret-patterns.mts",
    "vitest.typecheck.config.ts",
  ])("should protect %s", (path) => {
    const toolArgs = { path, new_str: "" };
    expect(getDenyReason({ toolName: "edit", toolArgs })).toBeTruthy();
  });

  it("should deny patches that touch protected configuration", () => {
    const toolArgs = "*** Begin Patch\n*** Update File: tsconfig.json\n";
    expect(getDenyReason({ toolName: "apply_patch", toolArgs })).toContain(
      "tsconfig.json",
    );
  });

  it("should deny a patch that moves a file onto protected configuration", () => {
    const toolArgs =
      "*** Begin Patch\n*** Update File: a.ts\n*** Move to: eslint.config.ts\n";
    expect(getDenyReason({ toolName: "apply_patch", toolArgs })).toContain(
      "eslint.config.ts",
    );
  });

  it("should check the lines a patch adds, not the ones it removes", () => {
    const line = `API_KEY=${"aB3dE6gH9jK2mN5pQ8sT"}`;
    const patch = (sign: string) => ({
      toolName: "apply_patch",
      toolArgs: `*** Begin Patch\n*** Update File: a.txt\n${sign}${line}\n`,
    });
    expect(getDenyReason(patch("+"))).toBeTruthy();
    expect(getDenyReason(patch("-"))).toBeUndefined();
  });

  it("should allow an edit that removes a credential", () => {
    const toolArgs = { path: "lib/a.ts", old_str: fakeKey, new_str: "" };
    expect(getDenyReason({ toolName: "edit", toolArgs })).toBeUndefined();
  });

  it("should allow ordinary writes and read-only tools", () => {
    const toolArgs = { path: "app/page.tsx", new_str: "<main />" };
    expect(getDenyReason({ toolName: "edit", toolArgs })).toBeUndefined();
    expect(
      getDenyReason({ toolName: "view", toolArgs: { path: "tsconfig.json" } }),
    ).toBeUndefined();
  });

  it("should print one deny decision when run as a hook", () => {
    const root = join(import.meta.dirname, "..");
    const { status, stdout } = spawnSync(
      join(root, "node_modules/.bin/tsx"),
      [join(root, "scripts/agent-guard.mts")],
      {
        encoding: "utf8",
        input: JSON.stringify({
          toolName: "edit",
          toolArgs: { path: "tsconfig.json" },
        }),
      },
    );
    expect(status).toBe(0);
    expect(JSON.parse(stdout)).toMatchObject({ permissionDecision: "deny" });
  });
});
