import { Router } from "express";
import {
  getMe,
  login,
  loginValidation,
  register,
  registerValidation,
} from "../controllers/authController.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const router = Router();

router.post("/register", registerValidation, validate, register);
router.post("/login", loginValidation, validate, login);
router.get("/me", authenticate, getMe);

export default router;
