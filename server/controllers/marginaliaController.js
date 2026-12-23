import { randomUUID } from "node:crypto";
import { body, param } from "express-validator";
import { PieceMarginalia } from "../models/index.js";
import { requireReadablePiece } from "../utils/pieceAccess.js";

export const marginaliaPieceIdValidation = [
  param("pieceId").isUUID().withMessage("pieceId must be a valid UUID"),
];

export const marginaliaLineValidation = [
  ...marginaliaPieceIdValidation,
  param("lineIndex")
    .isInt({ min: 0 })
    .withMessage("lineIndex must be a non-negative integer")
    .toInt(),
];

export const upsertMarginaliaValidation = [
  ...marginaliaLineValidation,
  body("line_text")
    .optional()
    .isString()
    .withMessage("line_text must be a string")
    .isLength({ max: 2000 })
    .withMessage("line_text must be at most 2,000 characters"),
  body("body")
    .isString()
    .withMessage("body must be a string")
    .isLength({ max: 10000 })
    .withMessage("Marginalia note must be at most 10,000 characters"),
];

/**
 * GET /api/pieces/:pieceId/marginalia
 * Lists all line-level marginalia belonging to the authenticated user for a piece.
 */
export async function listPieceMarginalia(req, res, next) {
  try {
    const { pieceId } = req.params;
    const docs = await PieceMarginalia.find({
      piece_id: pieceId,
      user_id: req.user.id,
    }).sort({ line_index: 1 });

    return res.status(200).json({
      status: "success",
      marginalia: docs.map((d) => d.toJSON()),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/pieces/:pieceId/marginalia/:lineIndex
 * Upserts a line-anchored private annotation for (piece_id, user_id, line_index).
 * Enforces RLS rule: parent piece must be owned by user OR public/unlisted.
 */
export async function upsertPieceMarginalia(req, res, next) {
  try {
    const { pieceId, lineIndex } = req.params;
    await requireReadablePiece(pieceId, req.user.id);

    const now = new Date();
    const setFields = {
      body: req.body.body,
      updated_at: now,
    };
    if ("line_text" in req.body) {
      setFields.line_text = req.body.line_text;
    }

    const doc = await PieceMarginalia.findOneAndUpdate(
      { piece_id: pieceId, user_id: req.user.id, line_index: lineIndex },
      {
        $set: setFields,
        $setOnInsert: {
          _id: randomUUID(),
          piece_id: pieceId,
          user_id: req.user.id,
          line_index: lineIndex,
          ...("line_text" in req.body ? {} : { line_text: "" }),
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
      marginalia: doc.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/pieces/:pieceId/marginalia/:lineIndex
 * Deletes the authenticated user's annotation at lineIndex for a piece.
 */
export async function deletePieceMarginalia(req, res, next) {
  try {
    const { pieceId, lineIndex } = req.params;
    const deleted = await PieceMarginalia.findOneAndDelete({
      piece_id: pieceId,
      user_id: req.user.id,
      line_index: lineIndex,
    });

    return res.status(200).json({
      status: "success",
      deleted: Boolean(deleted),
    });
  } catch (err) {
    return next(err);
  }
}
