import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"];

const csrfProtection = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (SAFE_METHODS.includes(req.method)) {
    return next();
  }

  const origin = req.get("Origin")?.replace(/\/+$/, "");

  if (!origin || origin !== env.CLIENT_URL) {
    console.warn(
      `CSRF blocked: origin="${origin ?? "none"}" expected="${env.CLIENT_URL}"`,
    );
    return next(new AppError("Invalid or missing request origin", 403));
  }

  next();
};

export default csrfProtection;
