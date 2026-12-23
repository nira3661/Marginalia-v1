import { randomUUID } from "node:crypto";
import { SystemLock, UserRole } from "../models/index.js";
import { logger } from "./logger.js";

const FIRST_OWNER_LOCK_ID = "first-owner";

/**
 * Atomic replacement for Postgres trigger `on_auth_user_created_assign_first_owner`.
 *
 * Uses a singleton document with a unique `_id` so it is atomic on BOTH
 * standalone MongoDB 7.0.x instances and replica sets (no transaction required).
 * The first user ever created receives both "admin" and "writer" roles.
 *
 * @param {string} userId - UUID string of the newly created user.
 * @returns {Promise<boolean>} true if this user was assigned as the first owner.
 */
export async function assignFirstOwner(userId) {
  // Fast path: if an admin role already exists, skip creating the lock.
  const existingAdmin = await UserRole.exists({ role: "admin" });
  if (existingAdmin) return false;

  try {
    // Atomic claim via unique primary key constraint on _id.
    await SystemLock.create({
      _id: FIRST_OWNER_LOCK_ID,
      user_id: userId,
      assigned_at: new Date(),
    });
  } catch (err) {
    if (err?.code === 11000) {
      // Another concurrent registration already claimed first-owner status.
      return false;
    }
    throw err;
  }

  try {
    await UserRole.bulkWrite(
      ["admin", "writer"].map((role) => ({
        updateOne: {
          filter: { user_id: userId, role },
          update: {
            $setOnInsert: {
              _id: randomUUID(),
              user_id: userId,
              role,
              created_at: new Date(),
            },
          },
          upsert: true,
        },
      })),
    );
    logger.info("Assigned first owner roles (admin, writer)", { userId });
    return true;
  } catch (err) {
    // Release the lock if role creation fails so the system isn't permanently ownerless.
    await SystemLock.deleteOne({ _id: FIRST_OWNER_LOCK_ID, user_id: userId }).catch(() => {});
    throw err;
  }
}

/**
 * Replacement for SQL `public.has_role(_user_id, _role)`.
 */
export async function hasRole(userId, role) {
  if (!userId || !role) return false;
  const exists = await UserRole.exists({ user_id: userId, role });
  return Boolean(exists);
}
