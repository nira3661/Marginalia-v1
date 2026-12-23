import { resolveUploadUrl } from "./api";
import type { StorageBucket } from "./pieces";

export const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
export const MAX_COVER_BYTES = 10 * 1024 * 1024;

export function isValidAudioUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

async function resolveStoredUrl(
  bucket: StorageBucket,
  path: string | null,
  externalUrl: string | null,
): Promise<string | null> {
  if (path) {
    return resolveUploadUrl(bucket, path);
  }
  return externalUrl?.trim() || null;
}

/** Resolves uploaded music paths to Express static /uploads/music/ URLs; external links pass through. */
export function resolveMusicSrc(piece: {
  music_storage_path: string | null;
  music_url: string | null;
}): Promise<string | null> {
  return resolveStoredUrl("music", piece.music_storage_path, piece.music_url);
}

export function resolveRecitationSrc(piece: {
  recitation_storage_path: string | null;
  recitation_url: string | null;
}): Promise<string | null> {
  return resolveStoredUrl("recitations", piece.recitation_storage_path, piece.recitation_url);
}

export function resolveCoverSrc(piece: {
  cover_image_storage_path: string | null;
  cover_image_url: string | null;
}): Promise<string | null> {
  return resolveStoredUrl("cover-art", piece.cover_image_storage_path, piece.cover_image_url);
}
