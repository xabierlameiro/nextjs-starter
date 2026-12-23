import { isIP } from "node:net";
import { env } from "@/lib/env";

type HeaderReader = Pick<Headers, "get">;

/**
 * Unwraps a quoted IP candidate: "1.2.3.4" → 1.2.3.4
 */
function unwrapQuotedIpCandidate(candidate: string): string {
  if (
    candidate.startsWith('"') &&
    candidate.endsWith('"') &&
    candidate.length > 1
  ) {
    return candidate.slice(1, -1).trim();
  }
  return candidate;
}

/**
 * Extracts the IP from a bracketed IPv6 candidate: [::1]:8080 → ::1
 * Returns null if the bracket format is invalid.
 */
function extractBracketedIpCandidate(candidate: string): null | string {
  const closingBracketIndex = candidate.indexOf("]");
  if (closingBracketIndex <= 1) return null;

  const bracketIp = candidate.slice(1, closingBracketIndex);
  const bracketRemainder = candidate.slice(closingBracketIndex + 1);
  if (bracketRemainder.length > 0 && !/^:\d+$/.test(bracketRemainder)) {
    return null;
  }

  return bracketIp;
}

/**
 * Strips the port from an IPv4:port candidate: 1.2.3.4:8080 → 1.2.3.4
 */
function stripIpv4Port(candidate: string): string {
  if (!candidate.includes(".") || !candidate.includes(":")) return candidate;

  const [possibleIpv4, possiblePort, ...remainder] = candidate.split(":");
  if (
    remainder.length === 0 &&
    possibleIpv4 !== undefined &&
    possibleIpv4.length > 0 &&
    possiblePort !== undefined &&
    /^\d+$/.test(possiblePort)
  ) {
    return possibleIpv4;
  }

  return candidate;
}

/**
 * Extracts and validates an IP candidate from a raw x-forwarded-for header value.
 * Returns null if the candidate is not a valid IPv4 or IPv6 address.
 * Never trusts the raw split result directly.
 */
export function sanitizeIpCandidate(rawCandidate: string): null | string {
  let candidate = rawCandidate.trim();
  if (candidate.length === 0) return null;

  candidate = unwrapQuotedIpCandidate(candidate);
  if (candidate.length === 0) return null;

  if (candidate.startsWith("[")) {
    const bracketedCandidate = extractBracketedIpCandidate(candidate);
    if (!bracketedCandidate) return null;
    candidate = bracketedCandidate;
  }

  candidate = stripIpv4Port(candidate);
  return isIP(candidate) > 0 ? candidate : null;
}

/**
 * Extracts and validates the client IP from a Next.js request.
 *
 * `x-forwarded-for` is appended to by each proxy, so the rightmost entries are the
 * ones your own infrastructure wrote and the leftmost is whatever the client sent.
 * Reading left-to-right therefore lets a caller pick their own identity: rotating
 * `X-Forwarded-For: 1.2.3.4` per request defeats every rate limit keyed on this value.
 *
 * The client IP is read `TRUSTED_PROXY_HOPS` entries from the right — the address the
 * outermost proxy you control observed. With the default of 0 the header is not trusted
 * at all and only platform-set headers are consulted.
 */
export function resolveRequestIp(request: Request): string {
  return resolveClientIp(request.headers);
}

/** Same as `resolveRequestIp`, for callers that only have `await headers()`. */
export function resolveClientIp(headers: HeaderReader): string {
  // Vercel overwrites this header, so it cannot be spoofed there. On any other host
  // it is just another client-supplied value, and must be ignored.
  if (env.VERCEL) {
    const platformIp = readHeaderIp(headers, "x-vercel-forwarded-for");
    if (platformIp) return platformIp;
  }

  // SKIP_ENV_VALIDATION also skips the default and the coercion to a number.
  const hops = Number(env.TRUSTED_PROXY_HOPS) || 0;
  if (hops === 0) return "unknown";

  return readTrustedForwardedFor(headers, hops) ?? "unknown";
}

/** Reads a single-value header and returns it only if it parses as an IP. */
function readHeaderIp(headers: HeaderReader, header: string): null | string {
  const value = headers.get(header);
  return value ? sanitizeIpCandidate(value) : null;
}

/** Reads x-forwarded-for `hops` entries from the right. */
function readTrustedForwardedFor(
  headers: HeaderReader,
  hops: number,
): null | string {
  const forwardedFor = headers.get("x-forwarded-for");
  if (!forwardedFor) return null;

  const entries = forwardedFor.split(",");
  // The last entry is written by the nearest proxy, so hop N is N entries from the end.
  const candidate = entries[entries.length - hops];
  return candidate === undefined ? null : sanitizeIpCandidate(candidate);
}
