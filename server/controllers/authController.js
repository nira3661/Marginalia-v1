import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { body, query } from "express-validator";
import { User } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import { assignFirstOwner } from "../utils/firstOwner.js";
import { signAuthToken } from "../utils/jwt.js";
import { logger } from "../utils/logger.js";
import { getUserRoles } from "../utils/pieceAccess.js";
import { sendEmail } from "../utils/sendEmail.js";

const BCRYPT_ROUNDS = 12;
const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const RESET_PASSWORD_TTL_MS = 15 * 60 * 1000; // 15 minutes
const FORGOT_PASSWORD_MESSAGE =
  "If an account with that email exists, a reset link has been sent.";

function generateToken() {
  return crypto.randomBytes(32).toString("hex");
}

function hashToken(rawToken) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function getFrontendUrl() {
  return (process.env.FRONTEND_URL || "http://localhost:8081").replace(/\/+$/, "");
}

function serializeUser(user) {
  const obj = user.toJSON();
  return {
    ...obj,
    isVerified: Boolean(obj.isVerified),
  };
}

export const registerValidation = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail(),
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
    .normalizeEmail(),
  body("password")
    .isString()
    .withMessage("Password is required")
    .notEmpty()
    .withMessage("Password is required"),
];

export const verifyEmailValidation = [
  query("token")
    .isString()
    .withMessage("Verification token is required")
    .trim()
    .notEmpty()
    .withMessage("Verification token is required"),
];

export const forgotPasswordValidation = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail(),
];

export const resetPasswordValidation = [
  body("token")
    .isString()
    .withMessage("Reset token is required")
    .trim()
    .notEmpty()
    .withMessage("Reset token is required"),
  body("password")
    .isString()
    .withMessage("Password must be a string")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
];

/**
 * POST /api/auth/register
 * Registers a new user with bcryptjs password hashing, runs atomic first-owner
 * bootstrap (assigning admin + writer to the very first account), sends an email
 * verification link via Resend, and returns a JWT.
 */
export async function register(req, res, next) {
  try {
    const { email, password } = req.body;

    const existing = await User.exists({ email });
    if (existing) {
      return next(new AppError("An account with this email already exists", 409));
    }

    const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const rawVerificationToken = generateToken();
    const verificationToken = hashToken(rawVerificationToken);
    const verificationExpires = new Date(Date.now() + VERIFICATION_TTL_MS);

    const user = await User.create({
      email,
      password_hash,
      providers: ["email"],
      isVerified: false,
      verificationToken,
      verificationExpires,
    });

    await assignFirstOwner(user._id);
    const roles = await getUserRoles(user._id);
    const token = signAuthToken(user);

    const verifyUrl = `${getFrontendUrl()}/verify-email?token=${encodeURIComponent(rawVerificationToken)}`;
    try {
      await sendEmail({
        to: user.email,
        subject: "Verify your email — Marginalia",
        html: `
          <div style="font-family: Georgia, serif; max-width: 520px; margin: 0 auto; color: #1c1917;">
            <h1 style="font-style: italic; font-weight: 400;">welcome to Marginalia</h1>
            <p style="font-family: system-ui, sans-serif; font-size: 14px; line-height: 1.6;">
              Please confirm your email address by following the link below. This link expires in 24 hours.
            </p>
            <p style="margin: 24px 0;">
              <a href="${verifyUrl}" style="display: inline-block; padding: 10px 20px; background: #1c1917; color: #fafaf9; text-decoration: none; border-radius: 999px; font-family: system-ui, sans-serif; font-size: 14px;">
                Verify email address
              </a>
            </p>
            <p style="font-family: system-ui, sans-serif; font-size: 12px; color: #78716c;">
              If the button does not work, copy and paste this link into your browser:<br />
              <a href="${verifyUrl}" style="color: #57534e;">${verifyUrl}</a>
            </p>
          </div>
        `,
      });
    } catch (emailErr) {
      logger.error("Failed to send verification email on register", {
        userId: user._id,
        email: user.email,
        message: emailErr instanceof Error ? emailErr.message : String(emailErr),
      });
    }

    logger.info("User registered", { userId: user._id, email: user.email, roles });

    return res.status(201).json({
      status: "success",
      token,
      user: serializeUser(user),
      roles,
      isWriter: roles.includes("writer"),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/verify-email?token=<rawToken>
 * Hashes the query token with SHA-256 and marks the matching user verified if unexpired.
 */
export async function verifyEmail(req, res, next) {
  try {
    const rawToken = String(req.query.token || "").trim();
    if (!rawToken) {
      return next(new AppError("Verification token is required", 400));
    }

    const hashedToken = hashToken(rawToken);
    const user = await User.findOne({
      verificationToken: hashedToken,
      verificationExpires: { $gt: new Date() },
    }).select("+verificationToken +verificationExpires");

    if (!user) {
      return next(new AppError("Verification token is invalid or has expired", 400));
    }

    user.isVerified = true;
    user.email_verified_at = new Date();
    user.verificationToken = undefined;
    user.verificationExpires = undefined;
    await user.save();

    logger.info("User email verified", { userId: user._id, email: user.email });

    return res.status(200).json({
      status: "success",
      message: "Email verified successfully.",
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Authenticates an email/password user and returns a signed JWT + roles.
 * Unverified users are not blocked so legacy accounts keep working smoothly.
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
      user: serializeUser(user),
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
      user: serializeUser(user),
      roles,
      isWriter: roles.includes("writer"),
      isAdmin: roles.includes("admin"),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/forgot-password
 * Generates a short-lived (15 min) SHA-256-hashed reset token and emails a reset link.
 * Always responds with the same generic 200 message to prevent email enumeration.
 */
export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email }).select("+resetPasswordToken +resetPasswordExpires");

    if (user) {
      const rawToken = generateToken();
      user.resetPasswordToken = hashToken(rawToken);
      user.resetPasswordExpires = new Date(Date.now() + RESET_PASSWORD_TTL_MS);
      await user.save();

      const resetUrl = `${getFrontendUrl()}/reset-password?token=${encodeURIComponent(rawToken)}`;
      try {
        await sendEmail({
          to: user.email,
          subject: "Reset your password — Marginalia",
          html: `
            <div style="font-family: Georgia, serif; max-width: 520px; margin: 0 auto; color: #1c1917;">
              <h1 style="font-style: italic; font-weight: 400;">reset your password</h1>
              <p style="font-family: system-ui, sans-serif; font-size: 14px; line-height: 1.6;">
                We received a request to reset the password for your Marginalia account. This link expires in 15 minutes.
              </p>
              <p style="margin: 24px 0;">
                <a href="${resetUrl}" style="display: inline-block; padding: 10px 20px; background: #1c1917; color: #fafaf9; text-decoration: none; border-radius: 999px; font-family: system-ui, sans-serif; font-size: 14px;">
                  Reset password
                </a>
              </p>
              <p style="font-family: system-ui, sans-serif; font-size: 12px; color: #78716c;">
                If you did not request this, you can safely ignore this email.<br />
                <a href="${resetUrl}" style="color: #57534e;">${resetUrl}</a>
              </p>
            </div>
          `,
        });
      } catch (emailErr) {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save();
        logger.error("Failed to send password reset email", {
          userId: user._id,
          email: user.email,
          message: emailErr instanceof Error ? emailErr.message : String(emailErr),
        });
      }
    }

    return res.status(200).json({
      status: "success",
      message: FORGOT_PASSWORD_MESSAGE,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/reset-password
 * Validates the reset token hash and expiry, updates the user's password, and clears the token.
 */
export async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    const hashedToken = hashToken(String(token).trim());

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select("+password_hash +resetPasswordToken +resetPasswordExpires");

    if (!user) {
      return next(new AppError("Reset token is invalid or has expired", 400));
    }

    user.password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    logger.info("User password reset", { userId: user._id, email: user.email });

    return res.status(200).json({
      status: "success",
      message: "Password has been reset successfully.",
    });
  } catch (err) {
    return next(err);
  }
}
