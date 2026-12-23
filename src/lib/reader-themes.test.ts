import { describe, expect, it } from "vitest";

import { DEFAULT_READER_THEME, parseReaderTheme, READER_THEMES } from "./reader-themes";

describe("reader environments", () => {
  it("offers the named reading environments including alpine-frost", () => {
    expect(READER_THEMES.map(({ value }) => value)).toEqual([
      "alpine-frost",
      "dark-maroon",
      "listening-room",
      "aged-parchment",
      "indigo-twilight",
      "muted-forest",
    ]);
  });

  it("starts in the Listening Room by default", () => {
    expect(DEFAULT_READER_THEME).toBe("listening-room");
  });

  it("rejects unknown saved theme values", () => {
    expect(parseReaderTheme("violet-dream")).toBeNull();
  });

  it("parses classic as alpine-frost for backward compatibility", () => {
    expect(parseReaderTheme("classic")).toBe("alpine-frost");
  });
});