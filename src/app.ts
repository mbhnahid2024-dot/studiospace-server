import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";

import { env } from "./config/env.js";
import { createAuth } from "./config/auth.js";
import { registerAuthRoutes } from "./routes/auth.routes.js";

import globalErrorHandler from "./middleware/globalErrorHandler.js";
import notFound from "./middleware/notFound.js";

export const createApp = (auth: ReturnType<typeof createAuth>) => {
  const app = express();

  // Security headers
  app.use(helmet());

  // CORS configuration
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  );

  // Request logging
  if (env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
  }

  // Rate limiter
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests. Please try again later.",
    },
  });

  app.use("/api", apiLimiter);

  // Better Auth routes must come before body parsers
  registerAuthRoutes(app, auth);

  // Request body parsers
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // Cookie parser
  app.use(cookieParser());

  // Health check
  app.get("/api/health", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "StudioSpace API is running",
      timestamp: new Date().toISOString(),
    });
  });

  // 404 handler
  app.use(notFound);

  // Global error handler
  app.use(globalErrorHandler);

  return app;
};
