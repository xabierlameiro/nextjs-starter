import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { SkipLink } from "@/components/skip-link";
import { ThemeProvider } from "@/components/theme-provider";
import { ANTI_FOUC_SCRIPT } from "@/lib/anti-fouc-script";
import {
  APP_DESCRIPTION,
  APP_LOCALE,
  APP_NAME,
  SITE_URL,
} from "@/lib/constants";
import { TRUSTED_TYPES_SCRIPT } from "@/lib/trusted-types-script";
import "@/app/globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    template: `%s | ${APP_NAME}`,
    default: APP_NAME,
  },
  description: APP_DESCRIPTION,
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: APP_NAME,
    description: APP_DESCRIPTION,
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: APP_NAME,
    description: APP_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
  width: "device-width",
  initialScale: 1,
};

// WebSite structured data (JSON-LD) helps Google understand site-level metadata.
// <script type="application/ld+json"> is not executable JS, so it is NOT subject
// to the script-src CSP directive.
// See: https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data
const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: APP_NAME,
  description: APP_DESCRIPTION,
  url: SITE_URL,
};

// When changing the app locale, update APP_LOCALE in lib/constants.ts.
// global-error.tsx also renders its own html tag and reads APP_LOCALE independently.
type LayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: Readonly<LayoutProps>) {
  return (
    <html lang={APP_LOCALE} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TRUSTED_TYPES_SCRIPT }} />
        {/* Applies the stored theme before first paint. It must sit inside <head>:
            React does not allow <script> as a direct child of <html>. */}
        <script dangerouslySetInnerHTML={{ __html: ANTI_FOUC_SCRIPT }} />
        <script
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteSchema)
              .replaceAll("<", String.raw`\u003c`)
              .replaceAll(">", String.raw`\u003e`),
          }}
          type="application/ld+json"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <SkipLink />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
