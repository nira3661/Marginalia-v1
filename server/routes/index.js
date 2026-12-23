import { Router } from "express";
import authRoutes from "./authRoutes.js";
import chatRoutes from "./chatRoutes.js";
import noteRoutes from "./noteRoutes.js";
import pieceRoutes from "./pieceRoutes.js";
import uploadRoutes from "./uploadRoutes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", service: "marginalia-server" });
});

router.use("/auth", authRoutes);
router.use("/pieces", pieceRoutes);
router.use("/notes", noteRoutes);
router.use("/uploads", uploadRoutes);
router.use("/public", chatRoutes);

export default router;
