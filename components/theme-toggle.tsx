"use client";

import { useAppStore } from "@/store/use-app-store";
import type { Theme } from "@/types";

const THEMES = ["system", "light", "dark"] as const satisfies readonly Theme[];

export function ThemeToggle() {
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);

  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      Theme
      <select
        className="h-8 rounded-md border border-input bg-background px-2 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
        onChange={(event) => {
          const next = THEMES.find((value) => value === event.target.value);
          if (next) setTheme(next);
        }}
        value={theme}
      >
        {THEMES.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    </label>
  );
}
