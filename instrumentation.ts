import type { Instrumentation } from "next";
import { env } from "@/lib/env";

/**
 * Server-side error observability, active out of the box.
 *
 * Next.js calls this for every uncaught error thrown while handling a request
 * (Server Components, Route Handlers, Server Actions, proxy). Errors are
 * forwarded to the structured logger (`lib/logger.ts`), which redacts
 * sensitive fields and emits JSON lines in production — ready for any
 * log-based alerting. Replace or extend with a vendor SDK via `register()`.
 *
 * `error.digest` is the hash Next.js also shows in the client-side error
 * boundary — logging it lets you correlate a user report with this entry.
 */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  const digest =
    error instanceof Error && "digest" in error
      ? // Safe: the `in` check above guarantees the property exists at runtime.
        (error as Error & { digest?: string }).digest
      : undefined;

  const payload = {
    digest,
    message: error instanceof Error ? error.message : String(error),
    method: request.method,
    // The query string can carry tokens or personal data.
    path: request.path.split("?")[0],
    routePath: context.routePath,
    routeType: context.routeType,
    routerKind: context.routerKind,
  };

  // process.env["NEXT_RUNTIME"] (sanctioned exception in instrumentation.ts):
  // the literal comparison lets Turbopack dead-code-eliminate the Node-only
  // logger (it writes to process.stdout/stderr) from the Edge bundle.
  if (process.env["NEXT_RUNTIME"] === "nodejs") {
    const { logger } = await import("@/lib/logger");
    logger.error("unhandled request error", payload);
    return;
  }

  // Edge runtime: console is the Web-API-safe sink; platform log drains capture it.
  console.error("unhandled request error", payload);
};

/**
 * Next.js Instrumentation Hook
 *
 * This file runs once when the Next.js server starts (both Node.js and Edge runtimes).
 * It is the recommended place to initialize error monitoring, distributed tracing,
 * and logging SDKs so they are active before any request is handled.
 *
 * Uncomment and configure one of the setups below when adding observability to
 * a project built on this template.
 *
 * @see https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 */
export async function register(): Promise<void> {
  if (env.NEXT_RUNTIME === "nodejs") {
    // Node.js runtime — full SDK access, runs in the main server process.
    //
    // ── Sentry ────────────────────────────────────────────────────────────────
    // pnpm add @sentry/nextjs
    // Then run: npx @sentry/wizard@latest -i nextjs
    //
    // await import("../sentry.server.config");
    //
    // ── Axiom (structured logging) ────────────────────────────────────────────
    // pnpm add next-axiom
    // Wrap next.config.ts export with withAxiom() from "next-axiom".
    // No instrumentation code needed here — withAxiom handles it.
    //
    // ── Highlight.io ──────────────────────────────────────────────────────────
    // pnpm add @highlight-run/node
    //
    // const { H } = await import("@highlight-run/node");
    // H.init({ projectID: process.env.HIGHLIGHT_PROJECT_ID ?? "" });
  }

  if (env.NEXT_RUNTIME === "edge") {
    // Edge runtime — limited to Web APIs; runs in proxy.ts and Edge Route Handlers.
    //
    // ── Sentry (Edge) ─────────────────────────────────────────────────────────
    // await import("../sentry.edge.config");
  }
}
