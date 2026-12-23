import React, { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  type LandingTheme,
  type ReaderTheme,
  DEFAULT_READER_THEME,
  READER_THEMES,
  parseLandingTheme,
  parseReaderTheme,
} from "@/lib/reader-themes";

export const THEME_STORAGE_KEY = "marginalia:theme";
export const SESSION_OVERRIDE_KEY = "marginalia:theme_override";
export const DEFAULT_GLOBAL_THEME: LandingTheme = "alpine-frost";

export function getSavedGlobalTheme(): LandingTheme {
  if (typeof window === "undefined") return DEFAULT_GLOBAL_THEME;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return parseLandingTheme(saved) ?? DEFAULT_GLOBAL_THEME;
  } catch {
    return DEFAULT_GLOBAL_THEME;
  }
}

export function saveGlobalTheme(theme: LandingTheme) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}

export function getSessionOverride(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(SESSION_OVERRIDE_KEY) === "true";
  } catch {
    return false;
  }
}

export function setSessionOverride(value: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (value) {
      window.sessionStorage.setItem(SESSION_OVERRIDE_KEY, "true");
    } else {
      window.sessionStorage.removeItem(SESSION_OVERRIDE_KEY);
    }
  } catch {
    // ignore
  }
}

export function applyThemeToDom(theme: LandingTheme) {
  if (typeof document === "undefined") return;
  const target = theme === "classic" ? "alpine-frost" : theme;
  document.documentElement.setAttribute("data-theme", target);
  READER_THEMES.forEach((t) => {
    document.documentElement.classList.remove(`theme-${t.value}`);
  });
  document.documentElement.classList.remove("theme-classic");
  document.documentElement.classList.add(`theme-${target}`);
}

export function resolveInitialReadingTheme({
  pieceTheme,
  globalTheme,
  hasSessionOverride,
}: {
  pieceTheme: unknown;
  globalTheme: LandingTheme;
  hasSessionOverride: boolean;
}): ReaderTheme {
  // If the user has manually selected a theme in this session, that overrides any piece default
  if (hasSessionOverride) {
    return parseReaderTheme(globalTheme) ?? DEFAULT_READER_THEME;
  }
  // If the piece has a writer-defined custom default theme, load that initially
  const writerTheme = parseReaderTheme(pieceTheme);
  if (writerTheme) {
    return writerTheme;
  }
  // Otherwise, fallback to the user's last chosen global theme
  return parseReaderTheme(globalTheme) ?? DEFAULT_READER_THEME;
}

interface ThemeContextValue {
  theme: LandingTheme;
  globalTheme: LandingTheme;
  setGlobalTheme: (theme: LandingTheme) => void;
  setPageTheme: (theme: LandingTheme) => void;
  hasSessionOverride: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [globalTheme, setGlobalThemeState] = useState<LandingTheme>(() => getSavedGlobalTheme());
  const [pageTheme, setPageThemeState] = useState<LandingTheme | null>(null);
  const [hasSessionOverride, setSessionOverrideState] = useState<boolean>(() => getSessionOverride());

  const activeTheme = pageTheme ?? globalTheme;

  useEffect(() => {
    applyThemeToDom(activeTheme);
  }, [activeTheme]);

  function setGlobalTheme(newTheme: LandingTheme) {
    setGlobalThemeState(newTheme);
    setPageThemeState(null);
    saveGlobalTheme(newTheme);
    setSessionOverride(true);
    setSessionOverrideState(true);
    applyThemeToDom(newTheme);
  }

  function setPageTheme(theme: LandingTheme) {
    setPageThemeState(theme);
    applyThemeToDom(theme);
  }

  return (
    <ThemeContext.Provider
      value={{
        theme: activeTheme,
        globalTheme,
        setGlobalTheme,
        setPageTheme,
        hasSessionOverride,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
