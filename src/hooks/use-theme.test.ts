import { describe, expect, it, beforeEach } from "vitest";

import {
  DEFAULT_GLOBAL_THEME,
  THEME_STORAGE_KEY,
  SESSION_OVERRIDE_KEY,
  getSavedGlobalTheme,
  saveGlobalTheme,
  getSessionOverride,
  setSessionOverride,
  resolveInitialReadingTheme,
} from "./use-theme";

describe("useTheme persistence and resolution", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  describe("Global theme persistence", () => {
    it("defaults to alpine-frost when no theme is saved", () => {
      expect(getSavedGlobalTheme()).toBe(DEFAULT_GLOBAL_THEME);
      expect(getSavedGlobalTheme()).toBe("alpine-frost");
    });

    it("saves and loads chosen global theme from localStorage", () => {
      saveGlobalTheme("dark-maroon");
      expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark-maroon");
      expect(getSavedGlobalTheme()).toBe("dark-maroon");
    });

    it("parses legacy classic theme as alpine-frost", () => {
      window.localStorage.setItem(THEME_STORAGE_KEY, "classic");
      expect(getSavedGlobalTheme()).toBe("alpine-frost");
    });

    it("falls back to default if localStorage has unknown theme value", () => {
      window.localStorage.setItem(THEME_STORAGE_KEY, "neon-rainbow");
      expect(getSavedGlobalTheme()).toBe(DEFAULT_GLOBAL_THEME);
    });
  });

  describe("Session override flag", () => {
    it("defaults to false", () => {
      expect(getSessionOverride()).toBe(false);
    });

    it("persists override to sessionStorage when set to true", () => {
      setSessionOverride(true);
      expect(window.sessionStorage.getItem(SESSION_OVERRIDE_KEY)).toBe("true");
      expect(getSessionOverride()).toBe(true);
    });

    it("clears override when set to false", () => {
      setSessionOverride(true);
      expect(getSessionOverride()).toBe(true);
      setSessionOverride(false);
      expect(getSessionOverride()).toBe(false);
    });
  });

  describe("resolveInitialReadingTheme", () => {
    it("applies the user's global theme when piece has no custom theme", () => {
      const theme = resolveInitialReadingTheme({
        pieceTheme: null,
        globalTheme: "aged-parchment",
        hasSessionOverride: false,
      });
      expect(theme).toBe("aged-parchment");
    });

    it("applies the user's global theme when piece has an empty string theme", () => {
      const theme = resolveInitialReadingTheme({
        pieceTheme: "",
        globalTheme: "muted-forest",
        hasSessionOverride: false,
      });
      expect(theme).toBe("muted-forest");
    });

    it("loads writer's explicit custom default initially when no session override", () => {
      const theme = resolveInitialReadingTheme({
        pieceTheme: "dark-maroon",
        globalTheme: "alpine-frost",
        hasSessionOverride: false,
      });
      expect(theme).toBe("dark-maroon");
    });

    it("overrides writer's default with user's global theme when user has a session override", () => {
      const theme = resolveInitialReadingTheme({
        pieceTheme: "dark-maroon",
        globalTheme: "indigo-twilight",
        hasSessionOverride: true,
      });
      expect(theme).toBe("indigo-twilight");
    });

    it("resolves classic to alpine-frost properly", () => {
      const theme = resolveInitialReadingTheme({
        pieceTheme: "classic",
        globalTheme: "alpine-frost",
        hasSessionOverride: false,
      });
      expect(theme).toBe("alpine-frost");
    });
  });
});
