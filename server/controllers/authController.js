import bcrypt from "bcryptjs";
import { body } from "express-validator";
import { User } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import { assignFirstOwner } from "../utils/firstOwner.js";
import { signAuthToken } from "../utils/jwt.js";
import { logger } from "../utils/logger.js";
import { getUserRoles } from "../utils/pieceAccess.js";

const BCRYPT_ROUNDS = 12;

export const registerValidation = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email address")
    .toLowerCase(),
  body("password")
    .isString()
    .withMessage("Password must be a string")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
];

export const loginValidation = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email address")
    .toLowerCase(),
  body("password")
    .isString()
    .withMessage("Password is required")
    .notEmpty()
    .withMessage("Password is required"),
];

/**
 * POST /api/auth/register
 * Registers a new user with bcryptjs password hashing, runs atomic first-owner
 * bootstrap (assigning admin + writer to the very first account), and returns a JWT.
 */
export async function register(req, res, next) {
  try {
    const { email, password } = req.body;

    const existing = await User.exists({ email });
    if (existing) {
      return next(new AppError("An account with this email already exists", 409));
    }

    const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({
      email,
      password_hash,
      providers: ["email"],
    });

    await assignFirstOwner(user._id);
    const roles = await getUserRoles(user._id);
    const token = signAuthToken(user);

    logger.info("User registered", { userId: user._id, email: user.email, roles });

    return res.status(201).json({
      status: "success",
      token,
      user: user.toJSON(),
      roles,
      isWriter: roles.includes("writer"),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Authenticates an email/password user and returns a signed JWT + roles.
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password_hash");
    if (!user || !user.password_hash) {
      return next(new AppError("Invalid email or password", 401));
    }

    const matches = await bcrypt.compare(password, user.password_hash);
    if (!matches) {
      return next(new AppError("Invalid email or password", 401));
    }

    const roles = await getUserRoles(user._id);
    const token = signAuthToken(user);

    logger.info("User logged in", { userId: user._id, email: user.email });

    return res.status(200).json({
      status: "success",
      token,
      user: user.toJSON(),
      roles,
      isWriter: roles.includes("writer"),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile and roles.
 */
export async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return next(new AppError("User not found", 404));
    }
    const roles = await getUserRoles(user._id);
    return res.status(200).json({
      status: "success",
      user: user.toJSON(),
      roles,
      isWriter: roles.includes("writer"),
      isAdmin: roles.includes("admin"),
    });
  } catch (err) {
    return next(err);
  }
}
