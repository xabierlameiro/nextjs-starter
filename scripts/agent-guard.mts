/**
 * preToolUse hook for GitHub Copilot, configured in .github/hooks/hooks.json.
 *
 * Reads the tool call from stdin and denies it when an agent tries to:
 *  - write something that looks like a credential, or
 *  - edit the lint, type-check, test, hook or CI configuration instead of fixing the code.
 *
 * Shell commands are not inspected; the pre-commit secret scan covers those. package.json
 * stays editable, because adding a dependency is ordinary work.
 * Set ALLOW_CONFIG_EDIT=1 to allow configuration changes.
 */
import { basename } from "node:path";
import { pathToFileURL } from "node:url";
import { scanSecrets } from "./scan-secrets.mjs";

// Lower case, because some file systems ignore it.
const PROTECTED_FILES = new Set([
  "agent-guard.mts",
  "ci.yml",
  "commit-msg",
  "commitlint.config.ts",
  "eslint.config.ts",
  "hooks.json",
  "knip.config.ts",
  "playwright.config.ts",
  "pre-commit",
  "scan-secrets.mts",
  "scan-staged.mts",
  "secret-patterns.mts",
  "tsconfig.json",
  "vitest.config.ts",
  "vitest.setup.ts",
  "vitest.typecheck.config.ts",
]);

const WRITE_TOOLS =
  /^(?:create|create_file|edit|multiedit|write|str_replace|str_replace_editor|apply_patch|insert_edit_into_file|replace_string_in_file|multi_replace_string_in_file)$/i;

type Input = Record<string, unknown>;

function isRecord(value: unknown): value is Input {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Arguments arrive as an object or as a JSON string, depending on the client. */
function parseArguments(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

/** Every string in the arguments, with the key it was found under. */
function collectStrings(value: unknown, key = ""): [string, string][] {
  if (typeof value === "string") return [[key, value]];
  if (Array.isArray(value)) {
    return value.flatMap((item) => collectStrings(item, key));
  }
  if (!isRecord(value)) return [];
  return Object.entries(value).flatMap(([name, item]) =>
    collectStrings(item, name),
  );
}

function getEditedFiles(strings: [string, string][]): string[] {
  const fromArguments = strings
    .filter(([key]) => /^(?:path|file_?path)$/i.test(key))
    .map(([, value]) => value);
  const fromPatch = strings.flatMap(([, value]) =>
    [
      ...value.matchAll(
        /^\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+)$/gm,
      ),
    ].map((match) => match[1] ?? ""),
  );
  return [...fromArguments, ...fromPatch].map((file) => file.trim());
}

/** What the call writes: not the text it replaces or the lines a patch removes. */
function getWrittenText([key, value]: [string, string]): string {
  if (/^old_?(?:str|string|text)$/i.test(key)) return "";
  if (!value.includes("*** Begin Patch")) return value;
  return value.replaceAll(/^-.*$/gm, "").replaceAll(/^\+/gm, "");
}

/** Returns the reason to deny the call, or undefined to allow it. */
export function getDenyReason(
  payload: unknown,
  { canEditConfig = false }: { canEditConfig?: boolean } = {},
): string | undefined {
  if (!isRecord(payload)) return "The hook payload is not a JSON object.";

  const tool = payload["toolName"] ?? payload["tool_name"];
  if (typeof tool !== "string" || !WRITE_TOOLS.test(tool)) return undefined;

  const strings = collectStrings(
    parseArguments(payload["toolArgs"] ?? payload["tool_input"]),
  );

  const protectedFile = getEditedFiles(strings).find((file) =>
    PROTECTED_FILES.has(basename(file.replaceAll("\\", "/")).toLowerCase()),
  );
  if (protectedFile && !canEditConfig) {
    return `${basename(protectedFile)} is protected. Fix the code instead of the rule, or ask the user to set ALLOW_CONFIG_EDIT=1.`;
  }

  return strings
    .map((entry) => scanSecrets(getWrittenText(entry)))
    .find((result) => !result.isAllowed)?.reason;
}

async function main() {
  let input = "";
  for await (const chunk of process.stdin) input += String(chunk);

  const reason = getDenyReason(JSON.parse(input), {
    canEditConfig: process.env["ALLOW_CONFIG_EDIT"] === "1",
  });
  if (reason) {
    console.log(
      JSON.stringify({
        permissionDecision: "deny",
        permissionDecisionReason: reason,
      }),
    );
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
