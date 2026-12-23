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
  const added = git(
    "diff",
    "--cached",
    "--unified=0",
    "--no-color",
    "--no-ext-diff",
    "--no-textconv",
    "--",
    file,
  )
    .split("\n")
    .filter((line) => line.startsWith("+") && !line.startsWith("+++ "))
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
