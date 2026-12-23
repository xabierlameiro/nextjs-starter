import type { Instrumentation } from "next";

/**
 * Next.js calls this for every uncaught error in a request: Server Components,
 * Route Handlers, Server Actions and proxy. The browser gets the same `digest`,
 * so it links a user report to its log entry.
 *
 * To start an SDK such as Sentry with the server, export `register()` here.
 * @see https://nextjs.org/docs/app/guides/instrumentation
 */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  // Next.js also compiles this file for the Edge runtime, where the logger cannot run.
  // Comparing the variable here lets the bundler leave the logger out of that build.
  if (process.env["NEXT_RUNTIME"] === "nodejs") {
    const { logger } = await import("@/lib/logger");
    const digest =
      error instanceof Error && "digest" in error
        ? // Safe: the `in` check above guarantees the property exists at runtime.
          (error as Error & { digest?: string }).digest
        : undefined;

    logger.error("unhandled request error", {
      digest,
      message: error instanceof Error ? error.message : String(error),
      method: request.method,
      // The query string can carry tokens or personal data.
      path: request.path.split("?")[0],
      routePath: context.routePath,
      routeType: context.routeType,
      routerKind: context.routerKind,
    });
  }
};
