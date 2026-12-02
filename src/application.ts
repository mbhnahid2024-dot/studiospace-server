import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";

import { env } from "./config/env.js";
import { createAuth } from "./config/auth.js";

import { registerAuthRoutes } from "./routes/auth.routes.js";
import { registerSessionRoutes } from "./routes/session.routes.js";
import { registerStudioRoutes } from "./routes/studio.routes.js";
import { registerBookingRoutes } from "./routes/booking.routes.js";
import { registerWishlistRoutes } from "./routes/wishlist.routes.js";
import { registerReviewRoutes } from "./routes/review.routes.js";
import { registerDashboardRoutes } from "./routes/dashboard.routes.js";
import { registerUploadRoutes } from "./routes/upload.routes.js";
import { registerInvoiceRoutes } from "./routes/invoice.routes.js";

import csrfProtection from "./middleware/csrf.js";
import globalErrorHandler from "./middleware/globalErrorHandler.js";
import notFound from "./middleware/notFound.js";

export const createApp = (auth: ReturnType<typeof createAuth>) => {
  const app = express();

  // Required behind Vercel's proxy (rate limiter, secure cookies, protocol)
  app.set("trust proxy", 1);

  // Security middleware
  app.use(helmet());

  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  );

  if (env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
  }

  // API rate limiter
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: env.NODE_ENV === "production" ? 300 : 5000,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests. Please try again later.",
    },
  });

  app.use("/api", apiLimiter);

  // Better Auth routes
  registerAuthRoutes(app, auth);

  // Body parsers
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));
  app.use(cookieParser());

  // Health check
  app.get("/api/health", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "StudioSpace API is running",
      timestamp: new Date().toISOString(),
    });
  });

  // CSRF protection
  app.use("/api", csrfProtection);

  // Authentication session routes
  registerSessionRoutes(app, auth);

  // Studio CRUD routes
  registerStudioRoutes(app);

  // Booking routes
  registerBookingRoutes(app);

  // Invoice routes
  registerInvoiceRoutes(app);

  // Wishlist routes
  registerWishlistRoutes(app);

  // Review routes
  registerReviewRoutes(app);

  // Dashboard routes
  registerDashboardRoutes(app);

  // Image upload routes (multer memory storage -> ImgBB)
  registerUploadRoutes(app);

  // Not found and global error handlers
  app.use(notFound);
  app.use(globalErrorHandler);

  return app;
};
