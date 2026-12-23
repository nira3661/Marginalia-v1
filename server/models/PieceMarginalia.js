import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

const pieceMarginaliaSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    piece_id: { type: String, ref: "Piece", required: true },
    user_id: { type: String, ref: "User", required: true },
    line_index: {
      type: Number,
      required: true,
      min: [0, "line_index must be >= 0"],
      validate: {
        validator: Number.isInteger,
        message: "line_index must be an integer",
      },
    },
    line_text: { type: String, default: "" },
    body: { type: String, default: "" },
  },
  {
    collection: "piece_marginalia",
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

// Mirrors SQL: UNIQUE (piece_id, user_id, line_index)
pieceMarginaliaSchema.index({ piece_id: 1, user_id: 1, line_index: 1 }, { unique: true });

export const PieceMarginalia =
  mongoose.models.PieceMarginalia ??
  mongoose.model("PieceMarginalia", pieceMarginaliaSchema);
