import { secretPatterns } from "./secret-patterns.mjs";

/**
 * Removes each `allow-secret-scan: <reason>` comment together with the line after it,
 * so an exception covers one line and not the whole file.
 */
function removeAllowedLines(content: string): string {
  return content.replaceAll(
    /^[ \t]*(?:\/\/|#|--|;|\/\*|\*|<!--)\s*allow-secret-scan\s*:[ \t]*[^\n]{8,}(?:\n[^\n]*)?/gm,
    "",
  );
}

export function findSecretMatch(content: string) {
  for (const entry of secretPatterns) {
    const expression = new RegExp(entry.pattern);
    if (expression.test(content)) {
      return entry;
    }
  }

  return undefined;
}

export function scanSecrets(content: string) {
  const match = findSecretMatch(removeAllowedLines(content));
  if (!match) return { isAllowed: true };

  return {
    isAllowed: false,
    match,
    reason: `Potential secret/credential detected (${match.label}).`,
  };
}
