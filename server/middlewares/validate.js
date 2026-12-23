import { validationResult } from "express-validator";
import { AppError } from "../utils/AppError.js";

/**
 * Runs after express-validator chains and converts validation failures
 * into a structured 400 AppError.
 */
export function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const details = result.array().map((err) => ({
    field: err.type === "field" ? err.path : err.type,
    message: err.msg,
  }));

  const firstMessage = details[0]?.message || "Validation failed";
  return next(new AppError(firstMessage, 400, details));
}
