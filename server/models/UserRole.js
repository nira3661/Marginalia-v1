import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { APP_ROLES } from "./constants.js";

const userRoleSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    user_id: { type: String, ref: "User", required: true, index: true },
    role: { type: String, enum: APP_ROLES, required: true },
    created_at: { type: Date, default: Date.now, immutable: true },
  },
  {
    collection: "user_roles",
    timestamps: false,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  },
);

// Mirrors SQL: UNIQUE (user_id, role)
userRoleSchema.index({ user_id: 1, role: 1 }, { unique: true });

export const UserRole =
  mongoose.models.UserRole ?? mongoose.model("UserRole", userRoleSchema);
