import type { Request, Response, NextFunction } from "express";
import { AUTH_COOKIE_NAME } from "../utils/cookie.js";
import { verifyToken } from "../utils/jwt.js";
import { AppError } from "../utils/AppError.js";

const authenticate = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];

    if (!token) {
      return next(new AppError("Authentication required", 401));
    }

    const user = verifyToken(token);

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
    };

    next();
  } catch {
    next(new AppError("Invalid or expired authentication token", 401));
  }
};

export default authenticate;
