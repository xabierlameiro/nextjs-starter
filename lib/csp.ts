/**
 * Content-Security-Policy for the whole app, served as a static header.
 *
 * `script-src` allows 'unsafe-inline' on purpose:
 *
 *  - A nonce is generated per request, so it would make every page dynamic. This app
 *    uses `cacheComponents`, where the static shell cannot know the nonce.
 *  - A hash list would block the inline `self.__next_f.push(...)` scripts that carry the
 *    RSC payload. Their content changes per page and build, and Next.js does not publish
 *    hashes for them, so React would never hydrate.
 *
 * Do not add a hash or a nonce next to 'unsafe-inline': browsers then ignore
 * 'unsafe-inline' and hydration breaks.
 *
 * What still limits scripts:
 *
 *  - 'self' blocks third-party origins.
 *  - `object-src`, `base-uri` and `frame-ancestors` close the usual ways around it.
 *  - `require-trusted-types-for 'script'` makes DOM sinks such as `innerHTML` throw.
 *    It is off in development, so check new dependencies with `pnpm test:e2e`.
 *    lib/trusted-types-script.ts allows only what Next.js itself needs. A dependency that
 *    writes HTML at runtime (some markdown or chart libraries) needs its own policy
 *    created with `trustedTypes.createPolicy()`. Do not widen the default one.
 *
 * If your pages are dynamic anyway, a nonce is stricter. See
 * https://nextjs.org/docs/app/guides/content-security-policy
 */
export function buildCsp(isDevelopment: boolean): string {
  const self = "'self'";
  // React 19 + Turbopack use eval() in development to reconstruct call stacks across
  // the server/client boundary. Never used in production.
  const unsafeEval = isDevelopment ? " 'unsafe-eval'" : "";

  return [
    `default-src ${self}`,
    `script-src ${self} 'unsafe-inline'${unsafeEval}`,
    // Tailwind and next/font emit inline style attributes, and there is no
    // cross-browser nonce/hash story for those yet.
    `style-src ${self} 'unsafe-inline'`,
    `img-src ${self} blob: data:`,
    `font-src ${self}`,
    "object-src 'none'",
    `base-uri ${self}`,
    `form-action ${self}`,
    "frame-ancestors 'none'",
    "worker-src 'none'",
    `manifest-src ${self}`,
    // Production only. The dev overlay and React's eval() write to the sinks that Trusted
    // Types close, and Safari would upgrade http://localhost to https.
    ...(isDevelopment
      ? []
      : ["upgrade-insecure-requests", "require-trusted-types-for 'script'"]),
  ].join("; ");
}
