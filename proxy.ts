import { type NextRequest, NextResponse } from "next/server";

// The CSP is a static header set in next.config.ts. See lib/csp.ts.
export default function proxy(req: NextRequest): NextResponse {
  // Short-circuit common exploit probes before any compute-intensive work runs.
  // Saves CPU, logging budget, and reduces attack surface for /.env, /.git, /wp-* scans.
  const { pathname } = req.nextUrl;
  if (
    pathname.startsWith("/.env") ||
    pathname.startsWith("/.git") ||
    pathname.startsWith("/wp-")
  ) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  // Trailing slashes matter: an unanchored `api` would also exclude a future
  // page route like /api-docs, which would then skip the probe short-circuit.
  matcher: ["/((?!api/|_next/static/|_next/image|favicon.ico).*)"],
};
