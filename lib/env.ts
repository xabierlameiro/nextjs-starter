import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

/**
 * Type-safe environment variables validated at build time and startup.
 * Add all env vars here — never use `process.env.*` directly elsewhere.
 *
 * Add `import "./lib/env"` at the top of
 * `next.config.ts` so validation runs during `next build`.
 *
 * To build without every variable, for example in a Docker image, run
 * `SKIP_ENV_VALIDATION=true pnpm build`. It also skips Zod defaults and coercion.
 */
export const env = createEnv({
  skipValidation: ["1", "true"].includes(
    process.env["SKIP_ENV_VALIDATION"] ?? "",
  ),
  /**
   * Server-side env vars — never exposed to the browser.
   * Do NOT prefix with NEXT_PUBLIC_.
   */
  server: {
    TRUSTED_PROXY_HOPS: z.coerce
      .number()
      .int()
      .min(0)
      .default(0)
      .describe(
        "Number of reverse proxies in front of the app that append to x-forwarded-for. The client IP is read that many hops from the right, so a client-supplied value cannot be spoofed. 0 means the header is untrusted entirely. On Vercel leave it at 0 — it overwrites the header and x-vercel-forwarded-for is used instead.",
      ),
    VERCEL: z
      .string()
      .optional()
      .describe(
        "Set to '1' by Vercel. x-vercel-forwarded-for is trusted only when present.",
      ),
    UPSTASH_REDIS_REST_URL: z
      .url()
      .optional()
      .describe(
        "Upstash Redis REST URL — required for distributed rate limiting across replicas",
      ),
    UPSTASH_REDIS_REST_TOKEN: z
      .string()
      .min(20)
      .optional()
      .describe(
        "Upstash Redis REST token — required for distributed rate limiting across replicas",
      ),

    LOG_LEVEL: z
      .enum(["debug", "info", "warn", "error"])
      .optional()
      .describe(
        "Logger minimum level — defaults to info in production, debug in development",
      ),

    // Node environment
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development")
      .describe("Runtime environment — set automatically by Next.js"),
    // Injected by Next.js — indicates which runtime is executing instrumentation.ts
    NEXT_RUNTIME: z
      .string()
      .optional()
      .describe("Runtime identifier injected by Next.js: 'nodejs' or 'edge'"),
  },

  /**
   * Client-side env vars — inlined into the browser bundle at build time.
   * ONLY put values here that are safe to expose to every user.
   * Never put tokens, secrets, or internal URLs here.
   */
  client: {
    NEXT_PUBLIC_APP_URL: z
      .url()
      .describe(
        "Canonical app URL — used for absolute links and OpenGraph metadata",
      ),
  },

  /**
   * Destructure `process.env` so @t3-oss/env-nextjs can read it.
   * Required — do not remove.
   */
  runtimeEnv: {
    TRUSTED_PROXY_HOPS: process.env["TRUSTED_PROXY_HOPS"],
    VERCEL: process.env["VERCEL"],
    UPSTASH_REDIS_REST_URL: process.env["UPSTASH_REDIS_REST_URL"],
    UPSTASH_REDIS_REST_TOKEN: process.env["UPSTASH_REDIS_REST_TOKEN"],
    LOG_LEVEL: process.env["LOG_LEVEL"],
    NODE_ENV: process.env.NODE_ENV,
    NEXT_RUNTIME: process.env["NEXT_RUNTIME"],
    NEXT_PUBLIC_APP_URL:
      process.env["NEXT_PUBLIC_APP_URL"] || "http://localhost:3000",
  },

  /**
   * Treat empty strings as undefined — catches misconfigured env vars
   * that are set to "" instead of being absent entirely.
   */
  emptyStringAsUndefined: true,
});
