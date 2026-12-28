/**
 * Blocks a commit when a staged addition looks like a credential.
 * Test files are skipped because they contain fake keys on purpose.
 */
import { execFileSync } from "node:child_process";
import { scanSecrets } from "./scan-secrets.mjs";

const isTestFile = (file: string) => /\.(?:test|spec)\.[cm]?tsx?$/.test(file);

function git(...args: string[]): string {
  return execFileSync("git", args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
}

const files = git("diff", "--cached", "--name-only", "--diff-filter=d", "-z")
  .split("\0")
  .filter((file) => file !== "" && !isTestFile(file));

let hasSecret = false;
for (const file of files) {
  const diff = git(
    // Without this, a name that starts with ":" is read as a pattern.
    "--literal-pathspecs",
    "diff",
    "--cached",
    "--unified=0",
    "--no-color",
    "--no-ext-diff",
    "--no-textconv",
    "--",
    file,
  ).split("\n");
  // The lines before the first hunk are the file header.
  const firstHunk = diff.findIndex((line) => line.startsWith("@@"));
  const added = diff
    .slice(firstHunk === -1 ? diff.length : firstHunk)
    .filter((line) => line.startsWith("+"))
    .map((line) => line.slice(1))
    .join("\n");
  const { isAllowed, reason } = scanSecrets(added);
  if (!isAllowed) {
    hasSecret = true;
    console.error(`${file}: ${reason}`);
  }
}

if (hasSecret) {
  console.error(
    "Move credentials to .env.local and read them from lib/env.ts.",
  );
  process.exit(1);
}
