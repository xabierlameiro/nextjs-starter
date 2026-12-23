import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ANTI_FOUC_SCRIPT } from "@/lib/anti-fouc-script";
import {
  APP_DESCRIPTION,
  APP_LOCALE,
  APP_NAME,
  SITE_URL,
} from "@/lib/constants";
import { TRUSTED_TYPES_SCRIPT } from "@/lib/trusted-types-script";

vi.mock("next/font/google", () => ({
  Geist: vi.fn(() => ({ variable: "font-geist-sans" })),
  Geist_Mono: vi.fn(() => ({ variable: "font-geist-mono" })),
}));

vi.mock("@/components/skip-link", () => ({
  SkipLink: () => <a href="#maincontent">Mock skip link</a>,
}));

vi.mock("@/components/theme-provider", () => ({
  ThemeProvider: ({ children }: Readonly<{ children: ReactNode }>) => (
    <div data-provider="theme">{children}</div>
  ),
}));

import RootLayout, { metadata, viewport } from "./layout";

function renderDocument() {
  const markup = renderToStaticMarkup(
    <RootLayout>
      <main id="maincontent">Page content</main>
    </RootLayout>,
  );

  const document = new DOMParser().parseFromString(markup, "text/html");

  return { document, markup };
}

describe("RootLayout", () => {
  it("should export metadata and viewport defaults from app constants", () => {
    expect(metadata.title).toMatchObject({
      default: APP_NAME,
      template: `%s | ${APP_NAME}`,
    });
    expect(metadata.description).toBe(APP_DESCRIPTION);
    expect(metadata.metadataBase?.toString()).toBe(
      new URL(SITE_URL).toString(),
    );
    expect(viewport.width).toBe("device-width");
    expect(viewport.initialScale).toBe(1);
    expect(viewport.themeColor).toEqual([
      { media: "(prefers-color-scheme: light)", color: "#ffffff" },
      { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
    ]);
  });

  it("should inject the Trusted Types and theme scripts first", () => {
    const { document } = renderDocument();
    const scripts = [...document.head.querySelectorAll("script")].map(
      ({ textContent }) => textContent,
    );
    // Trusted Types must be configured before any other script runs.
    expect(scripts.slice(0, 2)).toEqual([
      TRUSTED_TYPES_SCRIPT,
      ANTI_FOUC_SCRIPT,
    ]);
  });

  it("should apply font variables and antialiased class to the body element", () => {
    const { document } = renderDocument();
    expect(document.body.className).toContain("font-geist-sans");
    expect(document.body.className).toContain("font-geist-mono");
    expect(document.body.className).toContain("antialiased");
  });

  it("should set the html lang attribute from APP_LOCALE", () => {
    const { document } = renderDocument();
    expect(document.documentElement.lang).toBe(APP_LOCALE);
  });

  it("should render SkipLink as the first body child", () => {
    const { document } = renderDocument();
    expect(document.body.firstElementChild?.textContent).toBe("Mock skip link");
  });

  it("should wrap the page in ThemeProvider", () => {
    const { document } = renderDocument();
    const themeProvider = document.querySelector('[data-provider="theme"]');
    expect(themeProvider?.innerHTML).toContain(
      '<main id="maincontent">Page content</main>',
    );
  });
});
