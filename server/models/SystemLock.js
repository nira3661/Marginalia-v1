import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

const systemLockSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    user_id: { type: String, ref: "User", required: true },
    assigned_at: { type: Date, default: Date.now, immutable: true },
  },
  {
    collection: "system_locks",
    versionKey: false,
    timestamps: false,
  },
);

export const SystemLock =
  mongoose.models.SystemLock ?? mongoose.model("SystemLock", systemLockSchema);
