import { getDB } from "../config/db.js";
import type { Wishlist, Studio } from "../types/index.js";
import { AppError } from "../utils/AppError.js";
import catchAsync from "../utils/catchAsync.js";
import sendResponse from "../utils/sendResponse.js";
import { toObjectId } from "../utils/objectId.js";

const wishlists = () => getDB().collection<Wishlist>("wishlists");
const studios = () => getDB().collection<Studio>("studios");

// Add studio to wishlist
export const addToWishlist = catchAsync(async (req, res) => {
  const userId = req.user!.id;
  const studioId = toObjectId(req.params.studioId, "studio ID");

  const studio = await studios().findOne({ _id: studioId });

  if (!studio) {
    throw new AppError("Studio not found", 404);
  }

  const existing = await wishlists().findOne({
    userId,
    studioId,
  });

  if (existing) {
    throw new AppError("Studio is already in your wishlist", 409);
  }

  await wishlists().insertOne({
    userId,
    studioId,
    createdAt: new Date(),
  });

  return sendResponse(res, {
    statusCode: 201,
    message: "Studio added to wishlist successfully",
  });
});

// Get user's wishlist
export const getMyWishlist = catchAsync(async (req, res) => {
  const userId = req.user!.id;

  const savedItems = await wishlists()
    .find({ userId })
    .sort({ createdAt: -1 })
    .toArray();

  const studioIds = savedItems.map((item) => item.studioId);

  const savedStudios = await studios()
    .find({
      _id: { $in: studioIds },
    })
    .project({ hostEmail: 0 })
    .toArray();

  return sendResponse(res, {
    message: "Wishlist retrieved successfully",
    data: savedStudios,
  });
});

// Get wishlist studio IDs
export const getWishlistIds = catchAsync(async (req, res) => {
  const userId = req.user!.id;

  const savedItems = await wishlists()
    .find({ userId })
    .project({ studioId: 1 })
    .toArray();

  const ids = savedItems.map((item) => item.studioId.toString());

  return sendResponse(res, {
    message: "Wishlist IDs retrieved successfully",
    data: ids,
  });
});

// Remove studio from wishlist
export const removeFromWishlist = catchAsync(async (req, res) => {
  const userId = req.user!.id;
  const studioId = toObjectId(req.params.studioId, "studio ID");

  const result = await wishlists().deleteOne({
    userId,
    studioId,
  });

  if (result.deletedCount === 0) {
    throw new AppError("Studio not found in your wishlist", 404);
  }

  return sendResponse(res, {
    message: "Studio removed from wishlist successfully",
  });
});
