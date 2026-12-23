"use client";

import { type ReactNode, useEffect } from "react";
import { useAppStore } from "@/store/use-app-store";

/**
 * Reads the persisted `theme` from the Zustand store and applies
 * `class="dark"` to `document.documentElement` accordingly.
 *
 * When theme is "system", also subscribes to `prefers-color-scheme` changes
 * so the class updates immediately if the user switches OS appearance while
 * the tab is open — without requiring a page reload.
 *
 * Wrap the children of RootLayout with this component to enable
 * user-toggled dark mode alongside `prefers-color-scheme`.
 */
export function ThemeProvider({
  children,
}: Readonly<{ children: ReactNode }>): ReactNode {
  const theme = useAppStore((state) => state.theme);

  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = globalThis.matchMedia("(prefers-color-scheme: dark)");

    function applyTheme(prefersDark: boolean) {
      const shouldBeDark =
        theme === "dark" || (theme === "system" && prefersDark);
      root.classList.toggle("dark", shouldBeDark);
      // Add .light when explicitly selected so html:not(.light) in the CSS
      // @media (prefers-color-scheme: dark) block is suppressed even if OS is dark.
      root.classList.toggle("light", theme === "light");
    }

    applyTheme(mediaQuery.matches);

    // Only subscribe to OS changes when following the system preference.
    if (theme !== "system") return;

    function handleChange(event: MediaQueryListEvent) {
      applyTheme(event.matches);
    }

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [theme]);

  return children;
}
