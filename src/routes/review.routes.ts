import type { Express } from "express";
import authenticate from "../middleware/auth.js";

import {
  getStudioReviews,
  createReview,
} from "../controllers/review.controller.js";

export const registerReviewRoutes = (app: Express): void => {
  // Public: retrieve studio reviews
  app.get("/api/studios/:id/reviews", getStudioReviews);

  // Protected: submit a review
  app.post("/api/studios/:id/reviews", authenticate, createReview);
};
