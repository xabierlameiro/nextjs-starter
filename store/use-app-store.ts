import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Theme } from "@/types";

type AppState = {
  // Actions
  setTheme: (theme: Theme) => void;

  // UI State
  theme: Theme;
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // Initial state
      theme: "system",

      // Actions
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: "app-store", // localStorage key
      partialize: (state) => ({ theme: state.theme }),
    },
  ),
);
