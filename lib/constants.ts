import { env } from "@/lib/env";

export const APP_NAME = "Next.js Starter Template";
export const APP_DESCRIPTION =
  "A strict Next.js 16 starter with caching, security headers and tests already wired.";
export const APP_VERSION = "0.1.0";

// BCP 47 language tag used for the `lang` attribute in layout.tsx and global-error.tsx.
export const APP_LOCALE = "en";

export const SITE_URL = env.NEXT_PUBLIC_APP_URL;

export const ROUTES = {
  home: "/",
} as const;

export const API_ROUTES = {
  health: "/api/health",
} as const;
