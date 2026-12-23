export const APP_ROLES = ["admin", "writer"];

export const PIECE_COLLECTIONS = ["own", "loved"];

export const PIECE_VISIBILITIES = ["public", "unlisted", "private"];

// Superset of SQL CHECK constraint + frontend READER_THEMES + "Reader's Default" ("")
export const PIECE_THEMES = [
  "",
  "alpine-frost",
  "dark-maroon",
  "listening-room",
  "aged-parchment",
  "indigo-twilight",
  "muted-forest",
];

export const STORAGE_BUCKETS = ["music", "recitations", "cover-art"];

export const AUTH_PROVIDERS = ["email", "google", "lovable"];

export function normalizeTheme(value) {
  if (value === null || value === undefined) return "";
  if (value === "classic") return "alpine-frost";
  return value;
}
