/**
 * Safe font loader for next/og (Satori) OG image generation.
 *
 * Satori requirements:
 * - Must use .woff format (NOT .woff2 — Satori does not support WOFF2)
 * - Font data must be an ArrayBuffer
 * - Failures should not crash OG image generation
 */

type OgFontResult = {
  data: ArrayBuffer;
  name: string;
  style: "italic" | "normal";
  weight: 400 | 700;
};

export type OgFontOptions = {
  style?: "italic" | "normal";
  weight?: 400 | 700;
};

const fontCache = new Map<string, OgFontResult>();
const CACHE_MAX = 4;
const FETCH_TIMEOUT_MS = 3000;
const VALID_CONTENT_TYPES = new Set([
  "application/font-woff",
  "application/octet-stream",
  "font/woff",
]);
const WOFF2_CONTENT_TYPES = new Set(["application/font-woff2", "font/woff2"]);

/**
 * Loads a .woff font file for use with next/og ImageResponse.
 * Returns null on any error (timeout, bad MIME, network failure) so OG generation degrades gracefully.
 */
export async function loadOgFont(
  url: string,
  name: string,
  options: OgFontOptions = {},
): Promise<null | OgFontResult> {
  const cachedFont = fontCache.get(url);
  if (cachedFont) {
    return cachedFont;
  }

  const weight = options.weight ?? 400;
  const style = options.style ?? "normal";
  const abortController = new AbortController();
  const timeoutId = setTimeout(() => {
    abortController.abort();
  }, FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, { signal: abortController.signal });
    if (!response.ok) {
      return null;
    }

    const contentTypeHeader = response.headers.get("content-type") ?? "";
    const contentType =
      contentTypeHeader.split(";", 1)[0]?.trim().toLowerCase() ?? "";

    if (WOFF2_CONTENT_TYPES.has(contentType)) {
      console.warn(
        `[og-font] ${url} returned ${contentType} — Satori only supports .woff fonts and will crash on .woff2`,
      );
      return null;
    }

    if (!VALID_CONTENT_TYPES.has(contentType)) {
      return null;
    }

    const data = await response.arrayBuffer();
    const fontResult = { data, name, style, weight } satisfies OgFontResult;

    if (fontCache.size >= CACHE_MAX) {
      const oldestCacheKey = fontCache.keys().next().value;
      if (oldestCacheKey !== undefined) {
        fontCache.delete(oldestCacheKey);
      }
    }

    fontCache.set(url, fontResult);

    return fontResult;
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}
