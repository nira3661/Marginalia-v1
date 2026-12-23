import { Piece, UserRole } from "../models/index.js";
import { AppError } from "./AppError.js";

/**
 * Returns the array of role strings assigned to a user.
 */
export async function getUserRoles(userId) {
  const docs = await UserRole.find({ user_id: userId }).select("role -_id").lean();
  return docs.map((d) => d.role);
}

/**
 * Mirrors src/lib/music.ts isValidAudioUrl: accepts only full http/https URLs.
 */
export function isValidHttpUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Ensures a storage_path follows `<userId>/<filename>` with no traversal segments
 * and belongs to the given userId.
 */
export function isOwnedStoragePath(storagePath, userId) {
  if (typeof storagePath !== "string" || !storagePath.trim()) return false;
  if (storagePath.includes("..") || storagePath.includes("\\")) return false;
  const parts = storagePath.split("/");
  if (parts.length !== 2) return false;
  const [ownerFolder, filename] = parts;
  if (!ownerFolder || !filename) return false;
  return ownerFolder === userId;
}

/**
 * Mirrors SQL RLS visibility rule:
 *   p.author_id = auth.uid() OR p.visibility IN ('public', 'unlisted')
 */
export function canReadPiece(piece, userId) {
  if (!piece) return false;
  if (piece.visibility === "public" || piece.visibility === "unlisted") return true;
  return Boolean(userId && piece.author_id === userId);
}

/**
 * Loads a piece by ID and throws 404 if missing or not readable by the caller.
 */
export async function requireReadablePiece(pieceId, userId) {
  const piece = await Piece.findById(pieceId);
  if (!piece || !canReadPiece(piece, userId)) {
    throw new AppError("Piece not found", 404);
  }
  return piece;
}
