import { body, param } from "express-validator";
import { STORAGE_BUCKETS } from "../models/index.js";
import { createMediaUpload, getRelativeStoragePath } from "../middlewares/upload.js";
import { AppError } from "../utils/AppError.js";
import { removeUploadedFile } from "../utils/files.js";
import { logger } from "../utils/logger.js";
import { isOwnedStoragePath } from "../utils/pieceAccess.js";

const bucketUploaders = Object.fromEntries(
  STORAGE_BUCKETS.map((bucket) => [bucket, createMediaUpload(bucket).single("file")]),
);

export const bucketParamValidation = [
  param("bucket")
    .isIn(STORAGE_BUCKETS)
    .withMessage(`bucket must be one of: ${STORAGE_BUCKETS.join(", ")}`),
];

export const deleteUploadBodyValidation = [
  ...bucketParamValidation,
  body("storage_path")
    .optional()
    .isString()
    .withMessage("storage_path must be a string"),
];

/**
 * Multer middleware dispatcher selecting the right bucket uploader (music, recitations, cover-art).
 */
export function runBucketUpload(req, res, next) {
  const { bucket } = req.params;
  const uploader = bucketUploaders[bucket];
  if (!uploader) {
    return next(new AppError(`Unsupported upload bucket: ${bucket}`, 400));
  }
  return uploader(req, res, next);
}

/**
 * POST /api/uploads/:bucket
 * Writer-only: saves uploaded file to server/uploads/<bucket>/<userId>/<uuid>.<ext>
 * and returns its relative storage_path plus static Express URL.
 */
export function handleUpload(req, res, next) {
  try {
    if (!req.file) {
      return next(new AppError("No file provided (use multipart field name 'file')", 400));
    }

    const { bucket } = req.params;
    const storagePath = getRelativeStoragePath(req, req.file);
    if (!storagePath) {
      return next(new AppError("Failed to determine storage path", 500));
    }

    logger.info("Media uploaded", {
      bucket,
      storagePath,
      size: req.file.size,
      userId: req.user.id,
    });

    return res.status(201).json({
      status: "success",
      bucket,
      storage_path: storagePath,
      url: `/uploads/${bucket}/${storagePath}`,
      original_name: req.file.originalname,
      mime_type: req.file.mimetype,
      size: req.file.size,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/uploads/:bucket/*  (or DELETE /api/uploads/:bucket with body { storage_path })
 * Writer-only: verifies ownership (<userId>/<filename>) and deletes the file from disk.
 */
export async function handleDeleteUpload(req, res, next) {
  try {
    const { bucket } = req.params;
    const rawPath = req.params[0] || req.body?.storage_path || req.query?.storage_path;

    if (!rawPath || typeof rawPath !== "string") {
      return next(new AppError("storage_path is required", 400));
    }

    if (!isOwnedStoragePath(rawPath, req.user.id)) {
      return next(new AppError("Forbidden: you can only delete your own uploaded files", 403));
    }

    const deleted = await removeUploadedFile(bucket, rawPath);

    logger.info("Media delete requested", {
      bucket,
      storagePath: rawPath,
      deleted,
      userId: req.user.id,
    });

    return res.status(200).json({
      status: "success",
      bucket,
      storage_path: rawPath,
      deleted,
    });
  } catch (err) {
    return next(err);
  }
}
