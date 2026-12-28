import { env } from "@/lib/env";
import "server-only";

type LogLevel = "debug" | "error" | "info" | "warn";
type LogContext = Record<string, unknown>;

const LEVELS: Record<LogLevel, number> = {
  debug: 0,
  error: 3,
  info: 1,
  warn: 2,
};

/**
 * Substrings, not whole keys. An exact-match set only caught `token` and `secret`
 * spelled exactly that way, so `accessToken`, `apiKey`, `clientSecret`, `refreshToken`
 * and `set-cookie` were all logged in the clear — the shapes real code actually uses.
 *
 * Matching on substrings over-redacts before it under-redacts, which is the correct
 * direction for a logger. Keep entries lowercase without separators: keys are
 * lowercased and lose their `-` and `_` before comparison.
 */
const SENSITIVE_FIELD_PATTERNS = [
  "authorization",
  "cookie",
  "credential",
  "encryptionkey",
  "jwt",
  "passphrase",
  "passwd",
  "password",
  "privatekey",
  "pwd",
  "secret",
  "token",
  "apikey",
];

function isSensitiveField(key: string): boolean {
  const normalized = key.toLowerCase().replaceAll(/[-_]/g, "");
  return SENSITIVE_FIELD_PATTERNS.some((pattern) =>
    normalized.includes(pattern),
  );
}

// name=value, name: value and JSON, which can be escaped inside a string.
const SECRET_NAME = String.raw`(?:api[_-]?key|passphrase|passwd|password|pwd|secret|token)\\?["']?\s*[:=]\s*`;
const SECRET_VALUES = [
  String.raw`\\"[^"]*"`,
  String.raw`"(?:[^"\\]|\\.)*"?`,
  `'[^']*'?`,
  String.raw`[^\s&"',;]+`,
];

/** Credentials that end up inside text, such as the message of a failed connection. */
const CREDENTIALS_IN_TEXT: readonly [RegExp, string][] = [
  // scheme://user:password@host and scheme://token@host
  [/:\/\/[^\s/?#"'<>]*@/g, "://[REDACTED]@"],
  // The scheme is optional: Authorization: Basic abc
  [
    /(authorization\\?["']?\s*[:=]\s*\\?["']?)(?:\w+\s+)?[^\s"',;\\]+/gi,
    "$1[REDACTED]",
  ],
  [/\bBearer\s+[\w.~+/=-]{16,}/gi, "Bearer [REDACTED]"],
  [
    new RegExp(`(${SECRET_NAME})(?:${SECRET_VALUES.join("|")})`, "gi"),
    "$1[REDACTED]",
  ],
];

function redactText(text: string): string {
  return CREDENTIALS_IN_TEXT.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    text,
  );
}

function serializeError(
  error: Error,
  ancestors: readonly object[],
): LogContext {
  return {
    name: error.name,
    message: redactText(error.message),
    stack: error.stack === undefined ? undefined : redactText(error.stack),
    // Own enumerable extras such as `code` or `digest`.
    ...redactEntries(Object.entries(error), ancestors),
    ...(error.cause === undefined
      ? {}
      : { cause: redactValue(error.cause, ancestors) }),
  };
}

function redactEntries(
  entries: Iterable<[string, unknown]>,
  ancestors: readonly object[],
): LogContext {
  const result: LogContext = {};
  for (const [key, value] of entries) {
    result[key] = isSensitiveField(key)
      ? "[REDACTED]"
      : redactValue(value, ancestors);
  }
  return result;
}

/**
 * Error, Date, Headers and URL keep their data outside enumerable properties, so
 * walking them as plain objects would log `{}`. `ancestors` is the path from the
 * root: a repeated object on that path is a cycle.
 */
function redactValue(value: unknown, ancestors: readonly object[]): unknown {
  if (typeof value === "string") return redactText(value);
  if (typeof value === "bigint") return value.toString();
  if (value === null || typeof value !== "object") return value;
  if (ancestors.includes(value)) return "[Circular]";

  const path = [...ancestors, value];
  if (value instanceof Error) return serializeError(value, path);
  if (Array.isArray(value)) {
    return value.map((item: unknown) => redactValue(item, path));
  }
  if (value instanceof Headers) return redactEntries(value.entries(), path);
  if ("toJSON" in value && typeof value.toJSON === "function") {
    return redactValue((value.toJSON as () => unknown)(), path);
  }
  return redactEntries(Object.entries(value), path);
}

function redact(ctx: LogContext): LogContext {
  return redactEntries(Object.entries(ctx), [ctx]);
}

function getActiveLevel(): number {
  const envLevel = env.LOG_LEVEL;
  if (envLevel && envLevel in LEVELS) return LEVELS[envLevel];
  return env.NODE_ENV === "production" ? LEVELS.info : LEVELS.debug;
}

function isNodeServer(): boolean {
  return process.stdout != null;
}

function createLogger(bindings: LogContext = {}): Logger {
  function log(level: LogLevel, text: string, ctx: LogContext = {}): void {
    if (LEVELS[level] < getActiveLevel()) return;

    const msg = redactText(text);
    const merged = { ...bindings, ...ctx };
    const redacted = redact(merged);

    if (isNodeServer() && env.NODE_ENV === "production") {
      const line =
        JSON.stringify({
          ...redacted,
          level,
          msg,
          ts: new Date().toISOString(),
        }) + "\n";
      if (level === "error") {
        process.stderr.write(line);
      } else {
        process.stdout.write(line);
      }
    } else {
      const prefix = `[${level.toUpperCase()}]`;
      const args = Object.keys(redacted).length > 0 ? [redacted] : [];
      if (level === "error") {
        console.error(prefix, msg, ...args);
      } else if (level === "warn") {
        console.warn(prefix, msg, ...args);
      } else {
        console.log(prefix, msg, ...args);
      }
    }
  }

  return {
    child: (childBindings: LogContext) =>
      createLogger({ ...bindings, ...childBindings }),
    debug: (msg: string, ctx?: LogContext) => log("debug", msg, ctx),
    error: (msg: string, ctx?: LogContext) => log("error", msg, ctx),
    info: (msg: string, ctx?: LogContext) => log("info", msg, ctx),
    warn: (msg: string, ctx?: LogContext) => log("warn", msg, ctx),
  };
}

type Logger = {
  child: (bindings: LogContext) => Logger;
  debug: (msg: string, ctx?: LogContext) => void;
  error: (msg: string, ctx?: LogContext) => void;
  info: (msg: string, ctx?: LogContext) => void;
  warn: (msg: string, ctx?: LogContext) => void;
};

const logger = createLogger();

export { logger };
