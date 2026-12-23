/**
 * @vitest-environment node
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "@/lib/env";
import { resolveRequestIp, sanitizeIpCandidate } from "./ip";

// RFC 5737 documentation IP addresses (TEST-NET-1/2/3) — safe to use in tests; NOSONAR.
const PUBLIC_IPV4 = "203.0.113.1";
const DOC_IPV4 = "192.0.2.100"; // TEST-NET-1 — replaces private 192.168.x test
const LOOPBACK_IPV4 = "127.0.0.1";
const WHITESPACE_IPV4 = "198.51.100.4"; // TEST-NET-2 — used in whitespace/port tests
const PUBLIC_IPV6 = "2001:db8::1";
const LOOPBACK_IPV6 = "::1";
const BRACKETED_IPV6_WITH_PORT = "[2001:db8::1]:443";
const BRACKETED_LOOPBACK_IPV6 = "[::1]";
const QUOTED_IPV4 = '"198.51.100.4"';
const CIDR_STRING = "203.0.113.0/24";
// Stands in for a value an attacker puts in x-forwarded-for; must never be trusted.
const SPOOFED_IP = "192.0.2.55";

describe("sanitizeIpCandidate", () => {
  describe("valid IPv4", () => {
    it("should return a clean public IPv4 address", () => {
      expect(sanitizeIpCandidate(PUBLIC_IPV4)).toBe(PUBLIC_IPV4);
    });

    it("should return a private IPv4 address (caller decides whether to allow)", () => {
      expect(sanitizeIpCandidate(DOC_IPV4)).toBe(DOC_IPV4);
    });

    it("should return a loopback IPv4 address (caller decides whether to allow)", () => {
      expect(sanitizeIpCandidate(LOOPBACK_IPV4)).toBe(LOOPBACK_IPV4);
    });

    it("should strip whitespace before validating", () => {
      expect(sanitizeIpCandidate(`  ${WHITESPACE_IPV4}  `)).toBe(
        WHITESPACE_IPV4,
      );
    });
  });

  describe("valid IPv6", () => {
    it("should return a valid public IPv6 address", () => {
      expect(sanitizeIpCandidate(PUBLIC_IPV6)).toBe(PUBLIC_IPV6);
    });

    it("should return the loopback IPv6 address (caller decides whether to allow)", () => {
      expect(sanitizeIpCandidate(LOOPBACK_IPV6)).toBe(LOOPBACK_IPV6);
    });
  });

  describe("IPv4 with port", () => {
    it("should strip port suffix and return the bare IPv4", () => {
      expect(sanitizeIpCandidate(`${WHITESPACE_IPV4}:8080`)).toBe(
        WHITESPACE_IPV4,
      );
    });

    it("should return null when colon-separated parts do not form a valid IP:port", () => {
      // "1.2.3.4:notaport" — not a digit-only port, so stripping is skipped;
      // the full string fails isIP → null
      expect(sanitizeIpCandidate(`${WHITESPACE_IPV4}:notaport`)).toBeNull();
    });
  });

  describe("bracketed IPv6", () => {
    it("should extract the IP from a bracketed IPv6+port string", () => {
      expect(sanitizeIpCandidate(BRACKETED_IPV6_WITH_PORT)).toBe(PUBLIC_IPV6);
    });

    it("should extract the IP from a bracketed IPv6 string without port", () => {
      expect(sanitizeIpCandidate(BRACKETED_LOOPBACK_IPV6)).toBe(LOOPBACK_IPV6);
    });

    it("should return null when bracket content is invalid", () => {
      expect(sanitizeIpCandidate("[not-an-ip]:443")).toBeNull();
    });

    it("should return null when bracket remainder is not a valid port suffix", () => {
      // bracketRemainder = ":notaport" does not match /^:\d+$/ → null at line 28
      expect(sanitizeIpCandidate("[2001:db8::1]:notaport")).toBeNull();
    });
  });

  describe("quoted IP", () => {
    it("should unwrap a double-quoted IPv4 and return it", () => {
      expect(sanitizeIpCandidate(QUOTED_IPV4)).toBe(WHITESPACE_IPV4);
    });

    it("should return null when quoted content is not a valid IP", () => {
      expect(sanitizeIpCandidate('"not-an-ip"')).toBeNull();
    });
  });

  describe("invalid / empty inputs", () => {
    it("should return null for an empty string", () => {
      expect(sanitizeIpCandidate("")).toBeNull();
    });

    it("should return null for a whitespace-only string", () => {
      expect(sanitizeIpCandidate("   ")).toBeNull();
    });

    it("should return null for an arbitrary non-IP string", () => {
      expect(sanitizeIpCandidate("not-an-ip")).toBeNull();
    });

    it("should return null for a hostname", () => {
      expect(sanitizeIpCandidate("example.com")).toBeNull();
    });

    it("should return null for a CIDR notation string", () => {
      expect(sanitizeIpCandidate(CIDR_STRING)).toBeNull();
    });
  });
});

describe("resolveRequestIp", () => {
  function makeRequest(headers: Record<string, string>): Request {
    return new Request("https://example.com", { headers });
  }

  it("should ignore a client-supplied x-forwarded-for when no proxy is trusted", () => {
    // The spoofing case: with the default of zero trusted hops the header carries
    // no authority, so an attacker rotating it cannot mint a fresh rate-limit key.
    const req = makeRequest({ "x-forwarded-for": "203.0.113.1" });
    expect(resolveRequestIp(req)).toBe("unknown");
  });

  it("should ignore x-real-ip when no proxy is trusted", () => {
    const req = makeRequest({ "x-real-ip": "203.0.113.3" });
    expect(resolveRequestIp(req)).toBe("unknown");
  });

  it("should not trust proxy headers when env validation is skipped", () => {
    // Without validation the value is a string, or missing, instead of a number.
    vi.spyOn(env, "TRUSTED_PROXY_HOPS", "get").mockReturnValue(
      "0" as unknown as number,
    );
    const req = makeRequest({ "x-forwarded-for": SPOOFED_IP });
    expect(resolveRequestIp(req)).toBe("unknown");
  });

  it("should ignore x-vercel-forwarded-for outside Vercel", () => {
    const req = makeRequest({ "x-vercel-forwarded-for": SPOOFED_IP });
    expect(resolveRequestIp(req)).toBe("unknown");
  });

  it("should return 'unknown' when no IP headers are present", () => {
    const req = makeRequest({});
    expect(resolveRequestIp(req)).toBe("unknown");
  });

  describe("on Vercel", () => {
    beforeEach(() => {
      vi.spyOn(env, "VERCEL", "get").mockReturnValue("1");
    });

    it("should prefer the platform header over a spoofed x-forwarded-for", () => {
      const req = makeRequest({
        "x-vercel-forwarded-for": "203.0.113.9",
        "x-forwarded-for": SPOOFED_IP,
      });
      expect(resolveRequestIp(req)).toBe("203.0.113.9");
    });

    it("should return 'unknown' when the platform header is invalid", () => {
      const req = makeRequest({ "x-vercel-forwarded-for": "not-an-ip" });
      expect(resolveRequestIp(req)).toBe("unknown");
    });
  });

  describe("with one trusted proxy hop", () => {
    beforeEach(() => {
      vi.spyOn(env, "TRUSTED_PROXY_HOPS", "get").mockReturnValue(1);
    });

    it("should read the rightmost entry, not the client-supplied leftmost one", () => {
      // A proxy appends the peer address, so the last entry is the one it observed.
      const req = makeRequest({
        "x-forwarded-for": `${SPOOFED_IP}, 203.0.113.7`,
      });
      expect(resolveRequestIp(req)).toBe("203.0.113.7");
    });

    it("should ignore x-real-ip, which the proxy may pass through unchanged", () => {
      const req = makeRequest({ "x-real-ip": SPOOFED_IP });
      expect(resolveRequestIp(req)).toBe("unknown");
    });

    it("should return 'unknown' when the trusted entry is not a valid IP", () => {
      const req = makeRequest({ "x-forwarded-for": "not-an-ip" });
      expect(resolveRequestIp(req)).toBe("unknown");
    });
  });

  describe("with two trusted proxy hops", () => {
    beforeEach(() => {
      vi.spyOn(env, "TRUSTED_PROXY_HOPS", "get").mockReturnValue(2);
    });

    it("should read two entries from the right", () => {
      const req = makeRequest({
        "x-forwarded-for": `${SPOOFED_IP}, 203.0.113.7, 10.0.0.1`,
      });
      expect(resolveRequestIp(req)).toBe("203.0.113.7");
    });
  });
});
