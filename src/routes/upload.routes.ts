import type { Express } from "express";
import authenticate from "../middleware/auth.js";
import upload from "../middleware/upload.js";
import { uploadStudioImages } from "../controllers/upload.controller.js";

export const registerUploadRoutes = (app: Express): void => {
  app.post(
    "/api/upload/studio-images",
    authenticate,
    upload.array("images", 5),
    uploadStudioImages,
  );
};
