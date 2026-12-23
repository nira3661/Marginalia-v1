import { randomUUID } from "node:crypto";
import { body, param } from "express-validator";
import { PieceNote } from "../models/index.js";
import { requireReadablePiece } from "../utils/pieceAccess.js";

export const notePieceIdValidation = [
  param("pieceId").isUUID().withMessage("pieceId must be a valid UUID"),
];

export const upsertNoteValidation = [
  ...notePieceIdValidation,
  body("body")
    .isString()
    .withMessage("body must be a string")
    .isLength({ max: 60000 })
    .withMessage("Note must be at most 60,000 characters"),
];

/**
 * GET /api/notes
 * Lists all private notes belonging to the authenticated user.
 */
export async function listMyNotes(req, res, next) {
  try {
    const docs = await PieceNote.find({ user_id: req.user.id }).sort({ updated_at: -1 });
    return res.status(200).json({
      status: "success",
      notes: docs.map((d) => d.toJSON()),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/pieces/:pieceId/notes
 * Left edge drawer: returns the authenticated user's private note for a piece (or null).
 */
export async function getPieceNote(req, res, next) {
  try {
    const { pieceId } = req.params;
    const note = await PieceNote.findOne({ piece_id: pieceId, user_id: req.user.id });
    return res.status(200).json({
      status: "success",
      note: note ? note.toJSON() : null,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/pieces/:pieceId/notes
 * Left edge drawer autosave: upserts the authenticated user's private note for a piece.
 * Enforces RLS rule: parent piece must be owned by user OR public/unlisted.
 */
export async function upsertPieceNote(req, res, next) {
  try {
    const { pieceId } = req.params;
    await requireReadablePiece(pieceId, req.user.id);

    const now = new Date();
    const note = await PieceNote.findOneAndUpdate(
      { piece_id: pieceId, user_id: req.user.id },
      {
        $set: {
          body: req.body.body,
          updated_at: now,
        },
        $setOnInsert: {
          _id: randomUUID(),
          piece_id: pieceId,
          user_id: req.user.id,
          created_at: now,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      },
    );

    return res.status(200).json({
      status: "success",
      note: note.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/pieces/:pieceId/notes
 * Deletes the authenticated user's private note for a piece.
 */
export async function deletePieceNote(req, res, next) {
  try {
    const { pieceId } = req.params;
    const deleted = await PieceNote.findOneAndDelete({
      piece_id: pieceId,
      user_id: req.user.id,
    });

    return res.status(200).json({
      status: "success",
      deleted: Boolean(deleted),
    });
  } catch (err) {
    return next(err);
  }
}
