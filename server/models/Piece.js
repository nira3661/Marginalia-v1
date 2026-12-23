import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { removeUploadedFile } from "../utils/files.js";
import {
  PIECE_COLLECTIONS,
  PIECE_THEMES,
  PIECE_VISIBILITIES,
  normalizeTheme,
} from "./constants.js";
import { PieceMarginalia } from "./PieceMarginalia.js";
import { PieceNote } from "./PieceNote.js";

const pieceSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    author_id: { type: String, ref: "User", required: true },
    collection: {
      type: String,
      enum: PIECE_COLLECTIONS,
      default: "own",
      required: true,
    },
    title: { type: String, default: "", maxlength: 300 },
    original_author: { type: String, default: null, maxlength: 300 },
    source: { type: String, default: null },
    body: { type: String, default: "", maxlength: 60000 },
    music_url: { type: String, default: null },
    music_storage_path: { type: String, default: null },
    music_title: { type: String, default: null },
    recitation_url: { type: String, default: null },
    recitation_storage_path: { type: String, default: null },
    cover_image_url: { type: String, default: null },
    cover_image_storage_path: { type: String, default: null },
    origin_notes: { type: String, default: "" },
    origin_date: {
      type: String,
      default: null,
      match: [/^\d{4}-\d{2}-\d{2}$/, "origin_date must be formatted as YYYY-MM-DD"],
    },
    origin_location: { type: String, default: null },
    analysis: { type: String, default: "" },
    theme: {
      type: String,
      enum: PIECE_THEMES,
      default: "listening-room",
      set: normalizeTheme,
    },
    visibility: {
      type: String,
      enum: PIECE_VISIBILITIES,
      default: "public",
      required: true,
    },
    position: {
      type: Number,
      default: () => Date.now() / 1000,
      required: true,
    },
  },
  {
    collection: "pieces",
    suppressReservedKeysWarning: true, // Piece schema intentionally has a `collection` field
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  },
);

// Mirrors SQL indexes
pieceSchema.index({ collection: 1, position: 1 });
pieceSchema.index({ author_id: 1 });

// Sparse indexes for storage-object access lookups
pieceSchema.index({ music_storage_path: 1 }, { sparse: true });
pieceSchema.index({ recitation_storage_path: 1 }, { sparse: true });
pieceSchema.index({ cover_image_storage_path: 1 }, { sparse: true });

// Mirrors SQL ON DELETE CASCADE + cleans up all local uploaded media files.
async function cascadeDeletePiece(doc) {
  if (!doc?._id) return;

  await Promise.all([
    PieceNote.deleteMany({ piece_id: doc._id }),
    PieceMarginalia.deleteMany({ piece_id: doc._id }),
    removeUploadedFile("music", doc.music_storage_path),
    removeUploadedFile("recitations", doc.recitation_storage_path),
    removeUploadedFile("cover-art", doc.cover_image_storage_path),
  ]);
}

pieceSchema.post("findOneAndDelete", cascadeDeletePiece);
pieceSchema.post("deleteOne", { document: true, query: false }, cascadeDeletePiece);

/**
 * Helper to delete a piece with full cascade cleanup (DB children + local files).
 * Works cleanly even when callers only have the piece ID.
 */
pieceSchema.statics.deleteWithCascade = async function deleteWithCascade(pieceId) {
  const deleted = await this.findOneAndDelete({ _id: pieceId });
  return deleted;
};

export const Piece = mongoose.models.Piece ?? mongoose.model("Piece", pieceSchema);
