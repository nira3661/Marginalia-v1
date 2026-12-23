import { Router } from "express";
import { chatValidation, publicChat } from "../controllers/chatController.js";
import { validate } from "../middlewares/validate.js";

const router = Router();

// Mirrors src/routes/api/public/chat.ts (POST /api/public/chat)
router.post("/chat", chatValidation, validate, publicChat);

export default router;
