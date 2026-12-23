/**
 * @vitest-environment node
 */
import type { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import proxy from "./proxy";

// The proxy function reads request headers and nextUrl.pathname.
const mockReq = (pathname = "/"): NextRequest =>
  ({
    headers: new Headers(),
    nextUrl: { pathname },
  }) as unknown as NextRequest;

describe("proxy", () => {
  // CSP is served from next.config.ts headers() as a static policy so pages stay
  // statically renderable under cacheComponents. It is asserted in
  // lib/anti-fouc-script.test; proxy.ts must not set it per-request.
  it("should not set a Content-Security-Policy header", () => {
    const response = proxy(mockReq());
    expect(response.headers.get("Content-Security-Policy")).toBeNull();
  });

  it("should not set an x-nonce header", () => {
    // The old implementation set x-nonce on the request, but nothing ever read it and
    // the nonce never reached a script tag.
    const response = proxy(mockReq());
    expect(response.headers.get("x-nonce")).toBeNull();
  });

  describe("exploit path short-circuiting", () => {
    it("should return 403 for /.env probe", () => {
      const response = proxy(mockReq("/.env"));
      expect(response.status).toBe(403);
    });

    it("should return 403 for /.git/config probe", () => {
      const response = proxy(mockReq("/.git/config"));
      expect(response.status).toBe(403);
    });

    it("should return 403 for /wp-login.php probe", () => {
      const response = proxy(mockReq("/wp-login.php"));
      expect(response.status).toBe(403);
    });

    it("should return 403 for /wp-admin probe", () => {
      const response = proxy(mockReq("/wp-admin"));
      expect(response.status).toBe(403);
    });

    it("should not block normal routes", () => {
      const response = proxy(mockReq("/dashboard"));
      expect(response.status).not.toBe(403);
    });

    it("should not block /.well-known/* routes", () => {
      const response = proxy(mockReq("/.well-known/agent.json"));
      expect(response.status).not.toBe(403);
    });
  });
});
