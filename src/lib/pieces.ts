import { apiFetch } from "./api";

export type AppRole = "admin" | "writer";
export type Collection = "own" | "loved";
export type Visibility = "public" | "unlisted" | "private";
export type StorageBucket = "music" | "recitations" | "cover-art";

export type Piece = {
  id: string;
  author_id: string;
  collection: Collection;
  title: string;
  original_author: string | null;
  source: string | null;
  body: string;
  music_url: string | null;
  music_storage_path: string | null;
  music_title: string | null;
  recitation_url: string | null;
  recitation_storage_path: string | null;
  cover_image_url: string | null;
  cover_image_storage_path: string | null;
  origin_notes: string;
  origin_date: string | null;
  origin_location: string | null;
  analysis: string;
  theme: string;
  visibility: Visibility;
  position: number;
  created_at: string;
  updated_at: string;
};

export type PieceNote = {
  id: string;
  piece_id: string;
  user_id: string;
  body: string;
  created_at: string;
  updated_at: string;
};

export type PieceMarginalia = {
  id: string;
  piece_id: string;
  user_id: string;
  line_index: number;
  line_text: string;
  body: string;
  created_at: string;
  updated_at: string;
};

export const SITE_NAME = "Marginalia";

export const COLLECTIONS: Record<Collection, { label: string; short: string; blurb: string }> = {
  own: { label: "my writing", short: "mine", blurb: "notes, drafts and finished things I wrote" },
  loved: {
    label: "writings i love",
    short: "loved",
    blurb: "other people's words I keep coming back to",
  },
};

export const VISIBILITY: Record<Visibility, { label: string; hint: string }> = {
  public: { label: "Public", hint: "Shown in the archive for everyone." },
  unlisted: {
    label: "Unlisted",
    hint: "Hidden from the archive; anyone with the link can read it.",
  },
  private: { label: "Private", hint: "Only you can see it." },
};

export function parseCollection(value: string): Collection | null {
  return value === "own" || value === "loved" ? value : null;
}

/** Ordered ids that belong in the reading sequence for a collection. */
export async function fetchSequence(
  collection: Collection,
  _userId: string | null,
): Promise<string[]> {
  const res = await apiFetch<{ status: string; collection: Collection; ids: string[] }>(
    `/pieces/sequence?collection=${encodeURIComponent(collection)}`,
  );
  return res.ids ?? [];
}

export function excerpt(text: string, length = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > length ? `${clean.slice(0, length - 1)}…` : clean;
}
