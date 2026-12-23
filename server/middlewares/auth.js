import { User, UserRole } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import { verifyAuthToken } from "../utils/jwt.js";

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return token || null;
}

async function resolveUserFromToken(token) {
  const decoded = verifyAuthToken(token);
  const userId = decoded?.sub;
  if (!userId || typeof userId !== "string") {
    throw new AppError("Invalid authentication token", 401);
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User belonging to this token no longer exists", 401);
  }

  const roleDocs = await UserRole.find({ user_id: user._id }).select("role -_id").lean();
  const roles = roleDocs.map((r) => r.role);

  return {
    id: user._id,
    email: user.email,
    roles,
    isWriter: roles.includes("writer"),
    isAdmin: roles.includes("admin"),
  };
}

/**
 * Requires a valid JWT bearer token. Populates req.user.
 */
export async function authenticate(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new AppError("Authentication required", 401));
    }
    req.user = await resolveUserFromToken(token);
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Attaches req.user when a valid bearer token is provided; otherwise continues with req.user = null.
 */
export async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    req.user = await resolveUserFromToken(token);
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

/**
 * Requires req.user to hold at least one of the specified roles.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const hasAccess = allowedRoles.some((role) => req.user.roles.includes(role));
    if (!hasAccess) {
      return next(new AppError("Forbidden: insufficient permissions", 403));
    }
    return next();
  };
}
