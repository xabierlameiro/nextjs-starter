/**
 * @vitest-environment node
 */
import { afterEach, describe, expect, it, vi } from "vitest";

type MockedEnv = {
  LOG_LEVEL: "debug" | "error" | "info" | "warn" | undefined;
  NODE_ENV: "development" | "production" | "test";
};

const mockedEnv = vi.hoisted((): MockedEnv => ({
  LOG_LEVEL: undefined,
  NODE_ENV: "development",
}));

vi.mock("@/lib/env", () => ({
  env: mockedEnv,
}));

import { logger } from "@/lib/logger";

afterEach(() => {
  mockedEnv.LOG_LEVEL = undefined;
  mockedEnv.NODE_ENV = "development";
  vi.restoreAllMocks();
});

describe("logger", () => {
  describe("level filtering", () => {
    it("should suppress debug and info calls when LOG_LEVEL=warn", () => {
      mockedEnv.LOG_LEVEL = "warn";
      const spyWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

      logger.info("should be suppressed");
      logger.debug("also suppressed");

      expect(spyWarn).not.toHaveBeenCalled();
    });

    it("should emit warn and error calls when LOG_LEVEL=warn", () => {
      mockedEnv.LOG_LEVEL = "warn";
      const spyWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const spyError = vi.spyOn(console, "error").mockImplementation(() => {});

      logger.warn("this passes");
      logger.error("this passes too");

      expect(spyWarn).toHaveBeenCalledOnce();
      expect(spyError).toHaveBeenCalledOnce();
    });

    it("should emit all levels when LOG_LEVEL=debug", () => {
      mockedEnv.LOG_LEVEL = "debug";
      const spyLog = vi.spyOn(console, "log").mockImplementation(() => {});

      logger.debug("visible");
      logger.info("also visible");

      expect(spyLog).toHaveBeenCalledTimes(2);
    });
  });

  describe("JSON output in production", () => {
    it("should not let the context replace the level or the message", () => {
      mockedEnv.NODE_ENV = "production";
      const write = vi.spyOn(process.stdout, "write").mockReturnValue(true);

      logger.info("signed in", { level: "gold", msg: "other" });

      const line = JSON.parse(String(write.mock.calls[0]?.[0])) as unknown;
      expect(line).toMatchObject({ level: "info", msg: "signed in" });
    });

    it("should output parseable JSON with level, msg, ts and context fields to stdout", () => {
      mockedEnv.NODE_ENV = "production";
      const lines: string[] = [];
      const spyWrite = vi
        .spyOn(process.stdout, "write")
        .mockImplementation((chunk: unknown) => {
          lines.push(String(chunk));
          return true;
        });

      logger.info("payment_processed", { userId: "u1", amount: 99 });

      expect(spyWrite).toHaveBeenCalledOnce();
      const parsed = JSON.parse((lines[0] ?? "").trim()) as Record<
        string,
        unknown
      >;
      expect(parsed["level"]).toBe("info");
      expect(parsed["msg"]).toBe("payment_processed");
      expect(parsed["userId"]).toBe("u1");
      expect(parsed["amount"]).toBe(99);
      expect(typeof parsed["ts"]).toBe("string");
    });

    it("should write errors to stderr in production", () => {
      mockedEnv.NODE_ENV = "production";
      const lines: string[] = [];
      const spyWrite = vi
        .spyOn(process.stderr, "write")
        .mockImplementation((chunk: unknown) => {
          lines.push(String(chunk));
          return true;
        });

      logger.error("payment_failed", { orderId: "o1" });

      expect(spyWrite).toHaveBeenCalledOnce();
      const parsed = JSON.parse((lines[0] ?? "").trim()) as Record<
        string,
        unknown
      >;
      expect(parsed["level"]).toBe("error");
      expect(parsed["msg"]).toBe("payment_failed");
    });
  });

  describe("auto-redaction of sensitive fields", () => {
    it("should redact password field in production JSON", () => {
      mockedEnv.NODE_ENV = "production";
      const lines: string[] = [];
      vi.spyOn(process.stderr, "write").mockImplementation((chunk: unknown) => {
        lines.push(String(chunk));
        return true;
      });

      logger.error("login_failed", { email: "a@b.com", password: "hunter2" });

      expect(lines[0]).toContain("[REDACTED]");
      expect(lines[0]).not.toContain("hunter2");
    });

    it("should redact token, secret, authorization, cookie fields", () => {
      mockedEnv.NODE_ENV = "production";
      const lines: string[] = [];
      vi.spyOn(process.stdout, "write").mockImplementation((chunk: unknown) => {
        lines.push(String(chunk));
        return true;
      });

      logger.warn("request", {
        authorization: "Bearer xyz",
        cookie: "session=abc",
        secret: "sec456",
        token: "tok123",
      });

      const line = lines[0] ?? "";
      expect(line).not.toContain("tok123");
      expect(line).not.toContain("sec456");
      expect(line).not.toContain("Bearer xyz");
      expect(line).not.toContain("session=abc");
      expect(line.match(/"\[REDACTED\]"/g)?.length).toBe(4);
    });

    it("should redact compound secret field names, not only exact matches", () => {
      // An exact-match key set let every one of these through in the clear. These are
      // the spellings real code uses, so they are the ones that actually leak.
      mockedEnv.NODE_ENV = "production";
      const lines: string[] = [];
      vi.spyOn(process.stdout, "write").mockImplementation((chunk: unknown) => {
        lines.push(String(chunk));
        return true;
      });

      logger.warn("request", {
        accessToken: "at-leak",
        apiKey: "ak-leak",
        api_key: "ak2-leak",
        clientSecret: "cs-leak",
        passphrase: "pp-leak",
        privateKey: "pk-leak",
        refreshToken: "rt-leak",
        "set-cookie": "sc-leak",
        userPasswd: "pw-leak",
      });

      const line = lines[0] ?? "";
      for (const leaked of [
        "at-leak",
        "ak-leak",
        "ak2-leak",
        "cs-leak",
        "pp-leak",
        "pk-leak",
        "rt-leak",
        "sc-leak",
        "pw-leak",
      ])
        expect(line, `${leaked} was logged in the clear`).not.toContain(leaked);
      expect(line.match(/"\[REDACTED\]"/g)?.length).toBe(9);
    });

    it.each([
      [
        "connect failed postgres://admin:hunter2pass@db:5432/app",
        "hunter2pass",
      ],
      ["rejected Authorization: Bearer abcdef0123456789", "abcdef0123456789"],
      ["GET /reset?token=reset-value&lang=es", "reset-value"],
      ["login with password=hunter2pass", "hunter2pass"],
      ["config password: hunter2pass", "hunter2pass"],
      ['login with password="hunter2 pass"', 'pass"'],
      ['body {"password":"hunter2pass"}', "hunter2pass"],
      [String.raw`body "{\"password\":\"hunter2pass\"}"`, "hunter2pass"],
      ["rejected Authorization: Basic aHVudGVyMg==", "aHVudGVyMg"],
      ["clone https://hunter2pass@host/repo", "hunter2pass"],
      ["connect failed postgres://admin:one@hunter2pass@db/app", "hunter2pass"],
    ])("should redact credentials inside text: %s", (text, leaked) => {
      mockedEnv.NODE_ENV = "production";
      const write = vi.spyOn(process.stderr, "write").mockReturnValue(true);

      logger.error(text, { message: text, error: new Error(text) });

      const line = String(write.mock.calls[0]?.[0]);
      expect(line).not.toContain(leaked);
      expect(line).toContain("[REDACTED]");
    });

    it("should leave ordinary text unchanged", () => {
      mockedEnv.NODE_ENV = "production";
      const write = vi.spyOn(process.stdout, "write").mockReturnValue(true);
      const text =
        "GET http://localhost:3000/@me failed: bearer token is missing";

      logger.info(text);

      const line = JSON.parse(String(write.mock.calls[0]?.[0])) as unknown;
      expect(line).toMatchObject({ msg: text });
    });

    it("should not redact ordinary correlation fields", () => {
      // Over-redaction is the safe direction, but ids used for tracing must survive.
      mockedEnv.NODE_ENV = "production";
      const lines: string[] = [];
      vi.spyOn(process.stdout, "write").mockImplementation((chunk: unknown) => {
        lines.push(String(chunk));
        return true;
      });

      logger.warn("request", { requestId: "req-1", sessionId: "sess-1" });

      const line = lines[0] ?? "";
      expect(line).toContain("req-1");
      expect(line).toContain("sess-1");
    });

    it("should redact sensitive fields nested inside arrays", () => {
      mockedEnv.NODE_ENV = "production";
      const lines: string[] = [];
      vi.spyOn(process.stdout, "write").mockImplementation((chunk: unknown) => {
        lines.push(String(chunk));
        return true;
      });

      logger.info("batch", {
        items: [{ token: "leaked-value" }, { id: "safe" }],
      });

      expect(lines[0]).not.toContain("leaked-value");
      expect(lines[0]).toContain("[REDACTED]");
      expect(lines[0]).toContain("safe");
    });

    it("should pass non-sensitive fields through unchanged", () => {
      mockedEnv.NODE_ENV = "production";
      const lines: string[] = [];
      vi.spyOn(process.stdout, "write").mockImplementation((chunk: unknown) => {
        lines.push(String(chunk));
        return true;
      });

      logger.info("order_created", { orderId: "o1", userId: "u2" });

      const parsed = JSON.parse((lines[0] ?? "").trim()) as Record<
        string,
        unknown
      >;
      expect(parsed["orderId"]).toBe("o1");
      expect(parsed["userId"]).toBe("u2");
    });
  });

  describe("child logger", () => {
    it("should prepend bindings to every log call", () => {
      mockedEnv.NODE_ENV = "production";
      const lines: string[] = [];
      vi.spyOn(process.stdout, "write").mockImplementation((chunk: unknown) => {
        lines.push(String(chunk));
        return true;
      });

      const reqLogger = logger.child({ requestId: "req-abc" });
      reqLogger.info("handler_start");

      const parsed = JSON.parse((lines[0] ?? "").trim()) as Record<
        string,
        unknown
      >;
      expect(parsed["requestId"]).toBe("req-abc");
      expect(parsed["msg"]).toBe("handler_start");
    });

    it("should inherit parent redaction rules", () => {
      mockedEnv.NODE_ENV = "production";
      const lines: string[] = [];
      vi.spyOn(process.stdout, "write").mockImplementation((chunk: unknown) => {
        lines.push(String(chunk));
        return true;
      });

      const reqLogger = logger.child({ requestId: "x" });
      reqLogger.warn("auth_failed", { token: "secret123" });

      expect(lines[0]).toContain("[REDACTED]");
      expect(lines[0]).not.toContain("secret123");
    });

    it("should allow nested child loggers", () => {
      mockedEnv.NODE_ENV = "production";
      const lines: string[] = [];
      vi.spyOn(process.stdout, "write").mockImplementation((chunk: unknown) => {
        lines.push(String(chunk));
        return true;
      });

      const child = logger
        .child({ service: "payments" })
        .child({ traceId: "t1" });
      child.info("charge_started");

      const parsed = JSON.parse((lines[0] ?? "").trim()) as Record<
        string,
        unknown
      >;
      expect(parsed["service"]).toBe("payments");
      expect(parsed["traceId"]).toBe("t1");
    });
  });

  describe("dev pretty-print", () => {
    it("should use console.log for info and debug levels in development", () => {
      mockedEnv.NODE_ENV = "development";
      const spyLog = vi.spyOn(console, "log").mockImplementation(() => {});

      logger.info("simple message");

      expect(spyLog).toHaveBeenCalledOnce();
      expect(spyLog.mock.calls[0]?.[0]).toBe("[INFO]");
    });

    it("should use console.warn for warn level in development", () => {
      mockedEnv.NODE_ENV = "development";
      const spyWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

      logger.warn("warning message");

      expect(spyWarn).toHaveBeenCalledOnce();
      expect(spyWarn.mock.calls[0]?.[0]).toBe("[WARN]");
    });

    it("should use console.error for error level in development", () => {
      mockedEnv.NODE_ENV = "development";
      const spyError = vi.spyOn(console, "error").mockImplementation(() => {});

      logger.error("crash", { code: "ERR_500" });

      expect(spyError).toHaveBeenCalledOnce();
      expect(spyError.mock.calls[0]?.[0]).toBe("[ERROR]");
    });
  });

  describe("non-plain values", () => {
    function logInProduction(context: Record<string, unknown>) {
      mockedEnv.NODE_ENV = "production";
      const write = vi.spyOn(process.stderr, "write").mockReturnValue(true);
      logger.error("failed", context);
      return JSON.parse(String(write.mock.calls[0]?.[0])) as Record<
        string,
        unknown
      >;
    }

    it("should log the message, stack and cause of an Error", () => {
      const cause = new Error("socket closed");
      const entry = logInProduction({ error: new Error("boom", { cause }) });
      expect(entry["error"]).toMatchObject({
        name: "Error",
        message: "boom",
        stack: expect.stringContaining("boom") as string,
        cause: { message: "socket closed" },
      });
    });

    it("should serialize dates and redact sensitive headers", () => {
      const entry = logInProduction({
        at: new Date(0),
        headers: new Headers({
          "x-api-key": "k",
          authorization: "Bearer x",
          accept: "*/*",
        }),
      });
      expect(entry["at"]).toBe("1970-01-01T00:00:00.000Z");
      expect(entry["headers"]).toEqual({
        accept: "*/*",
        authorization: "[REDACTED]",
        "x-api-key": "[REDACTED]",
      });
    });

    it("should not overflow the stack when an object references itself", () => {
      const node: Record<string, unknown> = { id: 1 };
      node["self"] = node;
      const entry = logInProduction({ node });
      expect(entry["node"]).toEqual({ id: 1, self: "[Circular]" });
    });
  });
});
