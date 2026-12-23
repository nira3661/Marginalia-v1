import jwt from "jsonwebtoken";
import { AppError } from "./AppError.js";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError("Server configuration error: JWT_SECRET is not set.", 500);
  }
  return secret;
}

export function signAuthToken(user) {
  const secret = getJwtSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return jwt.sign(
    {
      sub: user.id ?? user._id,
      email: user.email,
    },
    secret,
    { expiresIn },
  );
}

export function verifyAuthToken(token) {
  const secret = getJwtSecret();
  return jwt.verify(token, secret);
}
