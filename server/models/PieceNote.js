import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

const pieceNoteSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    piece_id: { type: String, ref: "Piece", required: true },
    user_id: { type: String, ref: "User", required: true },
    body: { type: String, default: "" },
  },
  {
    collection: "piece_notes",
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

// Mirrors SQL: UNIQUE (piece_id, user_id)
pieceNoteSchema.index({ piece_id: 1, user_id: 1 }, { unique: true });

export const PieceNote =
  mongoose.models.PieceNote ?? mongoose.model("PieceNote", pieceNoteSchema);
