import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { AppError } from "../utils/AppError.js";
import { getBucketDir } from "../utils/files.js";

// Mirrors limits from src/lib/music.ts
export const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
export const MAX_COVER_BYTES = 10 * 1024 * 1024;

const BUCKET_RULES = {
  music: {
    maxBytes: MAX_AUDIO_BYTES,
    mimePrefix: "audio/",
    defaultExt: "mp3",
    errorMessage: "Only audio files are allowed (mp3, m4a, wav, ogg).",
  },
  recitations: {
    maxBytes: MAX_AUDIO_BYTES,
    mimePrefix: "audio/",
    defaultExt: "mp3",
    errorMessage: "Only audio files are allowed (mp3, m4a, wav, ogg).",
  },
  "cover-art": {
    maxBytes: MAX_COVER_BYTES,
    mimePrefix: "image/",
    defaultExt: "jpg",
    errorMessage: "Only image files are allowed for cover artwork.",
  },
};

/**
 * Creates a multer instance storing files at:
 *   server/uploads/<bucket>/<userId>/<uuid>.<ext>
 * matching the existing storage path convention.
 */
export function createMediaUpload(bucket) {
  const rule = BUCKET_RULES[bucket];
  if (!rule) {
    throw new Error(`Unsupported upload bucket: ${bucket}`);
  }

  const storage = multer.diskStorage({
    destination(req, _file, cb) {
      const userId = req.user?.id;
      if (!userId) {
        return cb(new AppError("Authentication required before uploading files", 401));
      }
      const userDir = path.join(getBucketDir(bucket), userId);
      fs.mkdir(userDir, { recursive: true }, (err) => {
        if (err) return cb(err);
        return cb(null, userDir);
      });
    },
    filename(_req, file, cb) {
      const rawExt = path.extname(file.originalname || "").slice(1).toLowerCase();
      const safeExt = rawExt.replace(/[^a-z0-9]/g, "") || rule.defaultExt;
      cb(null, `${randomUUID()}.${safeExt}`);
    },
  });

  const fileFilter = (_req, file, cb) => {
    if (!file.mimetype || !file.mimetype.startsWith(rule.mimePrefix)) {
      return cb(new AppError(rule.errorMessage, 400));
    }
    return cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: rule.maxBytes },
  });
}

/**
 * Returns the relative `<userId>/<filename>` storage path stored in Piece documents.
 */
export function getRelativeStoragePath(req, file) {
  if (!req.user?.id || !file?.filename) return null;
  return `${req.user.id}/${file.filename}`;
}
