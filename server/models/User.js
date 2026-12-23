import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { AUTH_PROVIDERS } from "./constants.js";
import { UserRole } from "./UserRole.js";

const userSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password_hash: {
      type: String,
      default: null,
      select: false, // Never returned unless explicitly requested via .select("+password_hash")
    },
    email_verified_at: {
      type: Date,
      default: null,
    },
    providers: {
      type: [String],
      enum: AUTH_PROVIDERS,
      default: ["email"],
    },
    provider_subject_ids: {
      type: Map,
      of: String,
      default: undefined,
    },
  },
  {
    collection: "users",
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.password_hash;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.password_hash;
        return ret;
      },
    },
  },
);

// Cascade delete user_roles when a user is deleted (mirrors ON DELETE CASCADE).
async function cascadeDeleteUser(doc) {
  if (!doc?._id) return;
  await UserRole.deleteMany({ user_id: doc._id });
}

userSchema.post("findOneAndDelete", cascadeDeleteUser);
userSchema.post("deleteOne", { document: true, query: false }, cascadeDeleteUser);

export const User = mongoose.models.User ?? mongoose.model("User", userSchema);
