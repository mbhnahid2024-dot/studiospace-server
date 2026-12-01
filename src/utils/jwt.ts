import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../config/env.js";

const JWT_ISSUER = "studiospace-api";
const JWT_AUDIENCE = "studiospace-client";

export interface AuthTokenPayload {
  id: string;
  email: string;
  name?: string;
}

export const generateToken = (user: AuthTokenPayload): string => {
  return jwt.sign(
    {
      email: user.email,
      name: user.name,
    },
    env.JWT_SECRET,
    {
      subject: user.id,
      expiresIn: `${env.JWT_EXPIRES_IN_MINUTES}m`,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithm: "HS256",
    },
  );
};

export const verifyToken = (token: string): AuthTokenPayload => {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    algorithms: ["HS256"],
  });

  if (
    typeof decoded === "string" ||
    !decoded.sub ||
    typeof decoded.email !== "string"
  ) {
    throw new Error("Invalid authentication token");
  }

  return {
    id: decoded.sub,
    email: decoded.email,
    ...(typeof decoded.name === "string" && { name: decoded.name }),
  };
};
