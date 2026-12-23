import { AppError } from "../utils/AppError.js";
import { logger } from "../utils/logger.js";

/**
 * Global Express error-handling middleware.
 */
export function errorHandler(err, req, res, _next) {
  let error = err;

  // Mongoose validation error
  if (error?.name === "ValidationError" && error.errors) {
    const details = Object.values(error.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    error = new AppError(details[0]?.message || "Validation failed", 400, details);
  }

  // Mongoose duplicate key error
  if (error?.code === 11000) {
    const fields = Object.keys(error.keyPattern || error.keyValue || {});
    const label = fields.length > 0 ? fields.join(", ") : "field";
    error = new AppError(`Duplicate value for ${label}`, 409, { fields });
  }

  // Mongoose cast error (invalid ID / type)
  if (error?.name === "CastError") {
    error = new AppError(`Invalid ${error.path}: ${error.value}`, 400);
  }

  // Invalid JSON request body
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    error = new AppError("Invalid JSON payload", 400);
  }

  // JWT errors
  if (error?.name === "JsonWebTokenError") {
    error = new AppError("Invalid authentication token", 401);
  }
  if (error?.name === "TokenExpiredError") {
    error = new AppError("Authentication token has expired", 401);
  }

  // Multer upload errors
  if (error?.name === "MulterError") {
    const statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "Uploaded file exceeds the maximum allowed size"
        : error.message;
    error = new AppError(message, statusCode);
  }

  const statusCode = error?.statusCode || 500;
  const isOperational = Boolean(error?.isOperational);

  if (statusCode >= 500) {
    logger.error("Unhandled server error", {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      message: err?.message,
      stack: err?.stack,
    });
  } else {
    logger.warn("Request error", {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      message: error?.message,
    });
  }

  const payload = {
    status: error?.status || (String(statusCode).startsWith("4") ? "fail" : "error"),
    error: isOperational ? error.message : "Internal server error",
  };

  if (error?.details !== undefined) {
    payload.details = error.details;
  }

  if (process.env.NODE_ENV !== "production" && err?.stack) {
    payload.stack = err.stack;
  }

  return res.status(statusCode).json(payload);
}
