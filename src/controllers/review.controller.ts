import { getDB } from "../config/db.js";
import type { Booking, Review, Studio } from "../types/index.js";
import { AppError } from "../utils/AppError.js";
import catchAsync from "../utils/catchAsync.js";
import sendResponse from "../utils/sendResponse.js";
import { toObjectId } from "../utils/objectId.js";
import { reviewSchema } from "../validators/review.validation.js";

const reviews = () => getDB().collection<Review>("reviews");
const bookings = () => getDB().collection<Booking>("bookings");
const studios = () => getDB().collection<Studio>("studios");

// Get reviews for a studio
export const getStudioReviews = catchAsync(async (req, res) => {
  const studioId = toObjectId(req.params.id, "studio ID");

  const studio = await studios().findOne({ _id: studioId });

  if (!studio) {
    throw new AppError("Studio not found", 404);
  }

  const result = await reviews()
    .find({ studioId })
    .sort({ createdAt: -1 })
    .toArray();

  return sendResponse(res, {
    message: "Studio reviews retrieved successfully",
    data: result,
  });
});

// Submit a studio review
export const createReview = catchAsync(async (req, res) => {
  const userId = req.user!.id;
  const studioId = toObjectId(req.params.id, "studio ID");

  const validatedData = reviewSchema.parse(req.body);

  const studio = await studios().findOne({ _id: studioId });

  if (!studio) {
    throw new AppError("Studio not found", 404);
  }

  if (studio.hostId === userId) {
    throw new AppError("You cannot review your own studio", 403);
  }

  // User must have a confirmed or completed booking
  const eligibleBooking = await bookings().findOne({
    studioId,
    customerId: userId,
    status: { $in: ["Confirmed", "Completed"] },
  });

  if (!eligibleBooking) {
    throw new AppError(
      "You must have a confirmed or completed booking to review this studio",
      403,
    );
  }

  // Prevent duplicate reviews
  const existingReview = await reviews().findOne({
    studioId,
    userId,
  });

  if (existingReview) {
    throw new AppError("You have already reviewed this studio", 409);
  }

  const review: Review = {
    studioId,
    userId,
    userName: req.user!.name ?? req.user!.email,
    userImage: null,
    rating: validatedData.rating,
    comment: validatedData.comment,
    createdAt: new Date(),
  };

  await reviews().insertOne(review);

  // Recalculate rating using all studio reviews
  const ratingStats = await reviews()
    .aggregate<{ averageRating: number; reviewCount: number }>([
      { $match: { studioId } },
      {
        $group: {
          _id: "$studioId",
          averageRating: { $avg: "$rating" },
          reviewCount: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const averageRating = ratingStats[0]?.averageRating ?? 0;
  const reviewCount = ratingStats[0]?.reviewCount ?? 0;

  await studios().updateOne(
    { _id: studioId },
    {
      $set: {
        averageRating: Number(averageRating.toFixed(2)),
        reviewCount,
        updatedAt: new Date(),
      },
    },
  );

  return sendResponse(res, {
    statusCode: 201,
    message: "Review submitted successfully",
    data: review,
  });
});
