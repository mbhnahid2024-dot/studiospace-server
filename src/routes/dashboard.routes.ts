import type { Express } from "express";
import authenticate from "../middleware/auth.js";
import { getDashboardStats } from "../controllers/dashboard.controller.js";

export const registerDashboardRoutes = (app: Express): void => {
  app.get("/api/dashboard/stats", authenticate, getDashboardStats);
};
