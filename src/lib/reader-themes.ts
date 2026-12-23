export const ALPINE_FROST_THEME = {
  value: "alpine-frost" as const,
  label: "Alpine Frost",
  description: "Cool mist paper, shadowy slate perimeter & frosty silver",
  swatch: "bg-palette-frost",
  bgHex: "#F2F4F7",
  accentHex: "#334155",
};

export const READER_THEMES = [
  ALPINE_FROST_THEME,
  {
    value: "dark-maroon",
    label: "Dark Maroon",
    description: "Deep wine velvet & crimson rose warmth",
    swatch: "bg-palette-maroon",
    bgHex: "#2B1117",
    accentHex: "#C94A5E",
  },
  {
    value: "listening-room",
    label: "Listening Room",
    description: "Pitch black warm charcoal & cadmium orange",
    swatch: "bg-palette-listening",
    bgHex: "#191817",
    accentHex: "#E06D3B",
  },
  {
    value: "aged-parchment",
    label: "Aged Parchment",
    description: "Cream linen paper, sepia ink & terracotta",
    swatch: "bg-palette-parchment",
    bgHex: "#F5EFE6",
    accentHex: "#964B32",
  },
  {
    value: "indigo-twilight",
    label: "Indigo Twilight",
    description: "Midnight navy, starlight & dusty cobalt",
    swatch: "bg-palette-indigo",
    bgHex: "#0F1626",
    accentHex: "#638ECC",
  },
  {
    value: "muted-forest",
    label: "Muted Forest",
    description: "Spruce moss, pale sage text & celadon",
    swatch: "bg-palette-forest",
    bgHex: "#141C16",
    accentHex: "#689D74",
  },
] as const;

export type ReaderTheme = (typeof READER_THEMES)[number]["value"];

export const DEFAULT_READER_THEME: ReaderTheme = "listening-room";

export function parseReaderTheme(value: unknown): ReaderTheme | null {
  if (value === "classic") return "alpine-frost";
  return READER_THEMES.find((theme) => theme.value === value)?.value ?? null;
}

export function parseLandingTheme(value: unknown): LandingTheme | null {
  if (value === "alpine-frost" || value === "classic") return "alpine-frost";
  return parseReaderTheme(value);
}

export function getThemeMeta(theme: ReaderTheme) {
  return READER_THEMES.find((t) => t.value === theme) ?? READER_THEMES[2];
}

export type LandingTheme = "alpine-frost" | "classic" | ReaderTheme;

/** Backward-compatible alias */
export const CLASSIC_THEME = {
  ...ALPINE_FROST_THEME,
  value: "classic" as const,
};

export function getLandingThemeMeta(theme: LandingTheme) {
  if (theme === "alpine-frost" || theme === "classic") return ALPINE_FROST_THEME;
  return getThemeMeta(theme);
}
