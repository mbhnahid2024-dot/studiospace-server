import { toNodeHandler } from "better-auth/node";
import type { createAuth } from "../config/auth.js";

export const registerAuthRoutes = (
  app: import("express").Express,
  auth: ReturnType<typeof createAuth>,
): void => {
  app.all("/api/auth/*", toNodeHandler(auth));
};
