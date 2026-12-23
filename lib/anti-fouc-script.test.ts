/**
 * @vitest-environment node
 */
import { describe, expect, it } from "vitest";
import { ANTI_FOUC_SCRIPT } from "./anti-fouc-script";
import { buildCsp } from "./csp";

function scriptSrcOf(csp: string): string {
  return /script-src [^;]*/.exec(csp)?.[0] ?? "";
}

describe("ANTI_FOUC_SCRIPT", () => {
  it("should be a single-line inline script with no external references", () => {
    expect(ANTI_FOUC_SCRIPT).not.toContain("\n");
    expect(ANTI_FOUC_SCRIPT).not.toMatch(/https?:\/\//);
  });

  it("should be permitted by the script-src directive", () => {
    expect(
      scriptSrcOf(buildCsp(false)),
      "The anti-FOUC script is inline; without 'unsafe-inline' it is blocked and the theme flashes on load.",
    ).toContain("'unsafe-inline'");
  });
});

describe("buildCsp", () => {
  it("should not pin a hash in script-src", () => {
    // A hash (or nonce) makes browsers ignore 'unsafe-inline' entirely, which blocks
    // Next's inline RSC payload scripts and leaves React unhydrated. This assertion
    // exists because that exact regression shipped once.
    expect(scriptSrcOf(buildCsp(false))).not.toMatch(/'sha\d{3}-/);
  });

  it("should not reference a nonce", () => {
    // A nonce would be inert unless proxy.ts set it on the *request* headers, and it
    // would force every page into dynamic rendering under cacheComponents.
    expect(buildCsp(false)).not.toContain("nonce-");
  });

  it("should not allow unsafe-eval in production", () => {
    expect(buildCsp(false)).not.toContain("'unsafe-eval'");
  });

  it("should allow unsafe-eval in development for React and Turbopack", () => {
    expect(buildCsp(true)).toContain("'unsafe-eval'");
  });

  it("should keep the directives that contain an inline-script injection", () => {
    // These are what still limits the blast radius of 'unsafe-inline'.
    const csp = buildCsp(false);

    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it("should require Trusted Types in production only", () => {
    expect(buildCsp(false)).toContain("require-trusted-types-for 'script'");
    expect(buildCsp(true)).not.toContain("require-trusted-types-for");
  });

  it("should not allow scripts from third-party origins", () => {
    expect(scriptSrcOf(buildCsp(false))).toBe(
      "script-src 'self' 'unsafe-inline'",
    );
  });
});
