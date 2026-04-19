import { useState, useEffect, type ReactNode } from "react";
import { ThemeContext } from "./theme-context";

export type Theme = "light" | "dark";
export type ThemeMode = Theme | "system";

export interface ThemeContextType {
  theme: Theme;
  resolvedTheme: Theme;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const THEME_STORAGE_KEY = "janus-theme";

function getSystemTheme(): Theme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function isThemeMode(value: string | null): value is ThemeMode {
  return value === "light" || value === "dark" || value === "system";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeMode(savedTheme) ? savedTheme : "system";
  });

  const [resolvedTheme, setResolvedTheme] = useState<Theme>(() =>
    themeMode === "system" ? getSystemTheme() : themeMode,
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const nextTheme = themeMode === "system" ? getSystemTheme() : themeMode;
      setResolvedTheme(nextTheme);

      const root = document.documentElement;
      root.classList.toggle("dark", nextTheme === "dark");
      root.style.colorScheme = nextTheme;
    };

    applyTheme();

    if (themeMode === "system") {
      mediaQuery.addEventListener("change", applyTheme);
      return () => mediaQuery.removeEventListener("change", applyTheme);
    }

    return undefined;
  }, [themeMode]);

  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, themeMode);
  }, [themeMode]);

  const toggleTheme = () => {
    setThemeModeState((prevMode) => {
      const activeTheme = prevMode === "system" ? getSystemTheme() : prevMode;
      return activeTheme === "dark" ? "light" : "dark";
    });
  };

  return (
    <ThemeContext.Provider
      value={{
        theme: resolvedTheme,
        resolvedTheme,
        themeMode,
        setThemeMode: setThemeModeState,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
