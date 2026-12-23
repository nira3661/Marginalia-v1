import { Router } from "express";
import {
  draftAnalysis,
  draftAnalysisValidation,
  pieceParamChatValidation,
  publicChat,
} from "../controllers/chatController.js";
import {
  createPiece,
  createPieceValidation,
  deletePiece,
  getMyPieces,
  getPieceById,
  getSequence,
  mineValidation,
  pieceIdValidation,
  reorderPieces,
  reorderPiecesValidation,
  sequenceValidation,
  updateAnalysisValidation,
  updateOriginValidation,
  updatePiece,
  updatePieceAnalysis,
  updatePieceOrigin,
  updatePieceValidation,
} from "../controllers/pieceController.js";
import { authenticate, optionalAuth, requireRole } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import marginaliaRoutes from "./marginaliaRoutes.js";
import { pieceNoteRouter } from "./noteRoutes.js";

const router = Router();

// Static routes MUST be registered before /:pieceId
router.get("/sequence", optionalAuth, sequenceValidation, validate, getSequence);
router.get("/mine", authenticate, mineValidation, validate, getMyPieces);
router.patch(
  "/reorder",
  authenticate,
  requireRole("writer"),
  reorderPiecesValidation,
  validate,
  reorderPieces,
);
router.post(
  "/analysis/draft",
  authenticate,
  requireRole("writer"),
  draftAnalysisValidation,
  validate,
  draftAnalysis,
);

// Piece CRUD
router.get("/:pieceId", optionalAuth, pieceIdValidation, validate, getPieceById);
router.post(
  "/",
  authenticate,
  requireRole("writer"),
  createPieceValidation,
  validate,
  createPiece,
);
router.patch("/:pieceId", authenticate, updatePieceValidation, validate, updatePiece);
router.delete("/:pieceId", authenticate, pieceIdValidation, validate, deletePiece);

// Edge drawers on a piece:
//   - Bottom drawer: analysis commentary + AI draft
router.patch(
  "/:pieceId/analysis",
  authenticate,
  updateAnalysisValidation,
  validate,
  updatePieceAnalysis,
);
router.post(
  "/:pieceId/analysis/draft",
  authenticate,
  requireRole("writer"),
  draftAnalysisValidation,
  validate,
  draftAnalysis,
);

//   - Top / slide-over drawer: The Origin (Palimpsest)
router.patch(
  "/:pieceId/origin",
  authenticate,
  updateOriginValidation,
  validate,
  updatePieceOrigin,
);

//   - Right edge drawer: AI reading companion (public/unlisted pieces only)
router.post("/:pieceId/chat", pieceParamChatValidation, validate, publicChat);

//   - Left edge drawer: private reader notes & line-level marginalia
router.use("/:pieceId/notes", pieceNoteRouter);
router.use("/:pieceId/marginalia", marginaliaRoutes);

export default router;
