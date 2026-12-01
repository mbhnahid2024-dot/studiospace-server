import type { Express } from "express";

import authenticate from "../middleware/auth.js";

import {
  listStudios,
  featuredStudios,
  getStudio,
  myStudios,
  myStudioById,
  createStudio,
  updateStudio,
  deleteStudio,
} from "../controllers/studio.controller.js";

export const registerStudioRoutes = (app: Express): void => {
  // Public studio routes
  app.get("/api/studios", listStudios);

  // Keep featured BEFORE /api/studios/:id
  app.get("/api/studios/featured", featuredStudios);

  app.get("/api/studios/:id", getStudio);

  // Protected owner routes
  app.get("/api/my-studios", authenticate, myStudios);

  app.get("/api/my-studios/:id", authenticate, myStudioById);

  app.post("/api/studios", authenticate, createStudio);

  app.patch("/api/studios/:id", authenticate, updateStudio);

  app.put("/api/studios/:id", authenticate, updateStudio);

  app.delete("/api/studios/:id", authenticate, deleteStudio);
};
