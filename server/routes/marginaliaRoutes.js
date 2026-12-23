import { Router } from "express";
import {
  deletePieceMarginalia,
  listPieceMarginalia,
  marginaliaLineValidation,
  marginaliaPieceIdValidation,
  upsertMarginaliaValidation,
  upsertPieceMarginalia,
} from "../controllers/marginaliaController.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

// Piece-scoped router mounted at /api/pieces/:pieceId/marginalia
const router = Router({ mergeParams: true });

router.use(authenticate);
router.get("/", marginaliaPieceIdValidation, validate, listPieceMarginalia);
router.put("/:lineIndex", upsertMarginaliaValidation, validate, upsertPieceMarginalia);
router.delete("/:lineIndex", marginaliaLineValidation, validate, deletePieceMarginalia);

export default router;
