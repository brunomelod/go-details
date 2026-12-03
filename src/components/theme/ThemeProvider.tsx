"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import {
  THEME_UPDATED_EVENT,
  applyTheme,
  getStoredTheme,
  type ThemeMode,
} from "@/lib/theme";
import { useBrowserSnapshot, useHydrated } from "@/lib/use-browser-store";

type ThemeContextValue = {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // The stored theme is the source of truth; ThemeInitScript applies it before paint.
  const theme = useBrowserSnapshot<ThemeMode>(getStoredTheme, "dark", [THEME_UPDATED_EVENT]);
  const ready = useHydrated();

  const setTheme = useCallback((mode: ThemeMode) => applyTheme(mode), []);

  const toggleTheme = useCallback(() => {
    applyTheme(getStoredTheme() === "dark" ? "light" : "dark");
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>
      {!ready ? <span className="sr-only" aria-hidden /> : null}
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
