import type { NextConfig } from "next";
import { buildCsp } from "./lib/csp";
// Validates env vars at build time and startup.
import "./lib/env";

const isDevelopment = process.env.NODE_ENV !== "production";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Matches frame-ancestors 'none' in the CSP.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  // Use "same-origin-allow-popups" if you add popup-based OAuth.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  // See lib/csp.ts for the trade-offs.
  { key: "Content-Security-Policy", value: buildCsp(isDevelopment) },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  typedRoutes: true,
  experimental: {
    // Adds integrity attributes to framework scripts.
    sri: { algorithm: "sha256" },
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  images: { formats: ["image/avif", "image/webp"] },
  logging: {
    // Full URLs can carry secrets in query params, so only log them in development.
    fetches: { fullUrl: isDevelopment },
    browserToTerminal: isDevelopment,
  },
};

export default nextConfig;
