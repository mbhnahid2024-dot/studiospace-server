import type { Express } from "express";
import authenticate from "../middleware/auth.js";

import {
  addToWishlist,
  getMyWishlist,
  getWishlistIds,
  removeFromWishlist,
} from "../controllers/wishlist.controller.js";

export const registerWishlistRoutes = (app: Express): void => {
  app.get("/api/wishlist/ids", authenticate, getWishlistIds);

  app.get("/api/wishlist", authenticate, getMyWishlist);

  app.post("/api/wishlist/:studioId", authenticate, addToWishlist);

  app.delete("/api/wishlist/:studioId", authenticate, removeFromWishlist);
};
