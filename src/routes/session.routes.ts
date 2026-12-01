import type { Express, Request, Response, NextFunction } from "express";
import type { createAuth } from "../config/auth.js";

import { generateToken } from "../utils/jwt.js";
import { setAuthCookie, clearAuthCookie } from "../utils/cookie.js";
import { AppError } from "../utils/AppError.js";
import authenticate from "../middleware/auth.js";
import catchAsync from "../utils/catchAsync.js";
import sendResponse from "../utils/sendResponse.js";

export const registerSessionRoutes = (
  app: Express,
  auth: ReturnType<typeof createAuth>,
): void => {
  // Exchange a Better Auth session for our API JWT
  app.post(
    "/api/session/token",
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const headers = new Headers();

      for (const [key, value] of Object.entries(req.headers)) {
        if (value !== undefined) {
          headers.set(key, Array.isArray(value) ? value.join(", ") : value);
        }
      }

      const session = await auth.api.getSession({ headers });

      if (!session) {
        return next(new AppError("Please log in first", 401));
      }

      const token = generateToken({
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      });

      setAuthCookie(res, token);

      return sendResponse(res, {
        message: "Authentication token created successfully",
        data: {
          user: {
            id: session.user.id,
            email: session.user.email,
            name: session.user.name,
          },
        },
      });
    }),
  );

  // Get the currently authenticated API user
  app.get("/api/session/me", authenticate, (req: Request, res: Response) => {
    return sendResponse(res, {
      message: "Authenticated user retrieved successfully",
      data: {
        user: req.user,
      },
    });
  });

  // Clear the Express JWT cookie
  app.post("/api/session/logout", (_req, res) => {
    clearAuthCookie(res);

    return sendResponse(res, {
      message: "Logged out successfully",
    });
  });
};
