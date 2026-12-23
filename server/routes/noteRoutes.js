import { Router } from "express";
import {
  deletePieceNote,
  getPieceNote,
  listMyNotes,
  notePieceIdValidation,
  upsertNoteValidation,
  upsertPieceNote,
} from "../controllers/noteController.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

// Piece-scoped router mounted at /api/pieces/:pieceId/notes
export const pieceNoteRouter = Router({ mergeParams: true });

pieceNoteRouter.use(authenticate);
pieceNoteRouter.get("/", notePieceIdValidation, validate, getPieceNote);
pieceNoteRouter.put("/", upsertNoteValidation, validate, upsertPieceNote);
pieceNoteRouter.delete("/", notePieceIdValidation, validate, deletePieceNote);

// User-scoped router mounted at /api/notes
const router = Router();
router.get("/", authenticate, listMyNotes);

export default router;
