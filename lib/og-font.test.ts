/**
 * @vitest-environment node
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("loadOgFont", () => {
  it("should return null on timeout", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    fetchMock.mockClear();
    fetchMock.mockImplementation(
      (_input, init): Promise<Response> =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(
              new DOMException("The operation was aborted.", "AbortError"),
            );
          });
        }),
    );

    const { loadOgFont } = await import("./og-font");

    const fontPromise = loadOgFont("https://example.com/geist.woff", "Geist");

    await vi.advanceTimersByTimeAsync(3000);

    await expect(fontPromise).resolves.toBeNull();
  });

  it("should return null on WOFF2 MIME type", async () => {
    const consoleWarnMock = vi
      .spyOn(console, "warn")
      .mockImplementation(() => {});
    const fetchMock = vi.spyOn(globalThis, "fetch");
    fetchMock.mockClear();
    fetchMock.mockResolvedValue(
      new Response(new ArrayBuffer(8), {
        headers: { "Content-Type": "font/woff2" },
        status: 200,
      }),
    );

    const { loadOgFont } = await import("./og-font");

    await expect(
      loadOgFont("https://example.com/geist.woff2", "Geist"),
    ).resolves.toBeNull();
    expect(consoleWarnMock).toHaveBeenCalledOnce();
  });

  it("should return null on network error", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    fetchMock.mockClear();
    fetchMock.mockRejectedValue(new Error("network failure"));

    const { loadOgFont } = await import("./og-font");

    await expect(
      loadOgFont("https://example.com/geist.woff", "Geist"),
    ).resolves.toBeNull();
  });

  it("should return font data on success", async () => {
    const fontData = new Uint8Array([1, 2, 3, 4]).buffer;

    const fetchMock = vi.spyOn(globalThis, "fetch");
    fetchMock.mockClear();
    fetchMock.mockResolvedValue(
      new Response(fontData, {
        headers: { "Content-Type": "font/woff" },
        status: 200,
      }),
    );

    const { loadOgFont } = await import("./og-font");

    await expect(
      loadOgFont("https://example.com/geist.woff", "Geist", {
        style: "italic",
        weight: 700,
      }),
    ).resolves.toEqual({
      data: fontData,
      name: "Geist",
      style: "italic",
      weight: 700,
    });
  });

  it("should use cache on second call", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    fetchMock.mockClear();
    fetchMock.mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3, 4]).buffer, {
        headers: { "Content-Type": "font/woff" },
        status: 200,
      }),
    );

    const { loadOgFont } = await import("./og-font");

    const firstResult = await loadOgFont(
      "https://example.com/geist.woff",
      "Geist",
    );
    const secondResult = await loadOgFont(
      "https://example.com/geist.woff",
      "Geist",
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(secondResult).toBe(firstResult);
  });
});
