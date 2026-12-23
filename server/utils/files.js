import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { STORAGE_BUCKETS } from "../models/constants.js";
import { logger } from "./logger.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_ROOT = path.resolve(__dirname, "..", "uploads");

export function getBucketDir(bucket) {
  if (!STORAGE_BUCKETS.includes(bucket)) {
    throw new Error(`Invalid storage bucket: ${bucket}`);
  }
  return path.join(UPLOADS_ROOT, bucket);
}

export function ensureUploadDirs() {
  for (const bucket of STORAGE_BUCKETS) {
    const dir = getBucketDir(bucket);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

/**
 * Safely resolves a relative storage path inside a bucket directory,
 * returning null if the path is empty or attempts directory traversal.
 */
export function resolveSafeUploadPath(bucket, relativePath) {
  if (!relativePath || typeof relativePath !== "string") return null;
  const bucketRoot = getBucketDir(bucket);
  const resolved = path.resolve(bucketRoot, relativePath);
  if (!resolved.startsWith(bucketRoot + path.sep)) {
    logger.warn("Blocked unsafe upload path traversal attempt", { bucket, relativePath });
    return null;
  }
  return resolved;
}

/**
 * Deletes a local uploaded file if it exists. Missing files are ignored.
 */
export async function removeUploadedFile(bucket, relativePath) {
  const fullPath = resolveSafeUploadPath(bucket, relativePath);
  if (!fullPath) return false;
  try {
    await fsp.unlink(fullPath);
    logger.debug("Deleted uploaded file", { bucket, relativePath });
    return true;
  } catch (err) {
    if (err && err.code === "ENOENT") return false;
    logger.warn("Failed to delete uploaded file", {
      bucket,
      relativePath,
      error: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}
