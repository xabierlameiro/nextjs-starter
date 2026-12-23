/**
 * @vitest-environment node
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { onRequestError } from "./instrumentation";

const { loggerErrorMock } = vi.hoisted(() => ({
  loggerErrorMock: vi.fn(),
}));

vi.mock("@/lib/logger", () => ({
  logger: { error: loggerErrorMock },
}));

vi.mock("@/lib/env", () => ({
  env: { NEXT_RUNTIME: "nodejs", NODE_ENV: "test" },
}));

const request = {
  headers: {},
  method: "GET",
  path: "/examples/use-cache",
} as const;

const context = {
  routePath: "/examples/use-cache",
  routeType: "render",
  routerKind: "App Router",
  renderSource: "react-server-components",
  revalidateReason: undefined,
} as const;

beforeEach(() => {
  loggerErrorMock.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("onRequestError", () => {
  it("should log the error message with route context on the Node runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    await onRequestError(
      new Error("boom"),
      { ...request, path: "/examples/use-cache?token=abc" },
      context,
    );

    expect(loggerErrorMock).toHaveBeenCalledExactlyOnceWith(
      "unhandled request error",
      expect.objectContaining({
        message: "boom",
        method: "GET",
        path: "/examples/use-cache",
        routeType: "render",
      }),
    );
  });

  it("should include the digest when the error carries one", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    const error = Object.assign(new Error("boom"), { digest: "abc123" });
    await onRequestError(error, request, context);

    expect(loggerErrorMock).toHaveBeenCalledWith(
      "unhandled request error",
      expect.objectContaining({ digest: "abc123" }),
    );
  });

  it("should stringify non-Error values instead of crashing", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    await onRequestError("string failure", request, context);

    expect(loggerErrorMock).toHaveBeenCalledWith(
      "unhandled request error",
      expect.objectContaining({ digest: undefined, message: "string failure" }),
    );
  });

  it("should fall back to console.error outside the Node runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    await onRequestError(new Error("edge boom"), request, context);

    expect(loggerErrorMock).not.toHaveBeenCalled();
    expect(consoleErrorSpy).toHaveBeenCalledExactlyOnceWith(
      "unhandled request error",
      expect.objectContaining({ message: "edge boom" }),
    );
  });
});
