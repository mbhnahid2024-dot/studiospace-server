import type { Filter } from "mongodb";
import { getDB } from "../config/db.js";
import type { Studio } from "../types/index.js";

import {
  studioSchema,
  studioUpdateSchema,
  studioListQuery,
} from "../validators/studio.validation.js";

import { AppError } from "../utils/AppError.js";
import catchAsync from "../utils/catchAsync.js";
import sendResponse from "../utils/sendResponse.js";
import { toObjectId } from "../utils/objectId.js";

const studios = () => getDB().collection<Studio>("studios");

const publicProjection = {
  hostEmail: 0,
};

const escapeRegex = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// GET /api/studios
export const listStudios = catchAsync(async (req, res) => {
  const query = studioListQuery.parse(req.query);

  const filter: Filter<Studio> = {};

  if (query.q) {
    const regex = {
      $regex: escapeRegex(query.q),
      $options: "i",
    };

    filter.$or = [
      { title: regex },
      { location: regex },
      { description: regex },
    ];
  }

  if (query.category) {
    filter.category = query.category;
  }

  if (query.location) {
    filter.location = {
      $regex: escapeRegex(query.location),
      $options: "i",
    };
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.hourlyRate = {
      ...(query.minPrice !== undefined && {
        $gte: query.minPrice,
      }),
      ...(query.maxPrice !== undefined && {
        $lte: query.maxPrice,
      }),
    };
  }

  if (query.capacity !== undefined) {
    filter.maxCapacity = {
      $gte: query.capacity,
    };
  }

  if (query.amenities) {
    const amenities = query.amenities
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (amenities.length > 0) {
      filter.amenities = { $all: amenities };
    }
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { hourlyRate: 1, createdAt: -1 },
    price_desc: { hourlyRate: -1, createdAt: -1 },
    rating: {
      averageRating: -1,
      reviewCount: -1,
      createdAt: -1,
    },
  } as const;

  const [items, total] = await Promise.all([
    studios()
      .find(filter, { projection: publicProjection })
      .sort(sortMap[query.sort])
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .toArray(),

    studios().countDocuments(filter),
  ]);

  return sendResponse(res, {
    message: "Studios retrieved successfully",
    data: {
      items,
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        pages: Math.max(1, Math.ceil(total / query.limit)),
      },
    },
  });
});

// GET /api/studios/featured
export const featuredStudios = catchAsync(async (_req, res) => {
  const items = await studios()
    .find({}, { projection: publicProjection })
    .sort({
      averageRating: -1,
      createdAt: -1,
    })
    .limit(6)
    .toArray();

  return sendResponse(res, {
    message: "Featured studios retrieved successfully",
    data: items,
  });
});

// GET /api/studios/:id
export const getStudio = catchAsync(async (req, res) => {
  const studio = await studios().findOne(
    {
      _id: toObjectId(req.params.id, "studio ID"),
    },
    {
      projection: publicProjection,
    },
  );

  if (!studio) {
    throw new AppError("Studio not found", 404);
  }

  return sendResponse(res, {
    message: "Studio retrieved successfully",
    data: studio,
  });
});

// GET /api/my-studios
export const myStudios = catchAsync(async (req, res) => {
  const items = await studios()
    .find({ hostId: req.user!.id })
    .sort({ createdAt: -1 })
    .toArray();

  return sendResponse(res, {
    message: "Your studios retrieved successfully",
    data: items,
  });
});

// GET /api/my-studios/:id
export const myStudioById = catchAsync(async (req, res) => {
  const studio = await studios().findOne({
    _id: toObjectId(req.params.id, "studio ID"),
  });

  if (!studio) {
    throw new AppError("Studio not found", 404);
  }

  if (studio.hostId !== req.user!.id) {
    throw new AppError("You can only access your own studios", 403);
  }

  return sendResponse(res, {
    message: "Your studio retrieved successfully",
    data: studio,
  });
});

// POST /api/studios
export const createStudio = catchAsync(async (req, res) => {
  const input = studioSchema.parse(req.body);
  const user = req.user!;

  const now = new Date();

  const studio: Studio = {
    ...input,

    // Never trust owner information sent by the frontend.
    hostId: user.id,
    hostName: user.name ?? "",
    hostEmail: user.email,
    hostImage: null,

    averageRating: 0,
    reviewCount: 0,

    createdAt: now,
    updatedAt: now,
  };

  const result = await studios().insertOne(studio);

  return sendResponse(res, {
    statusCode: 201,
    message: "Studio created successfully",
    data: {
      _id: result.insertedId,
      ...studio,
    },
  });
});

// PATCH /api/studios/:id
export const updateStudio = catchAsync(async (req, res) => {
  const id = toObjectId(req.params.id, "studio ID");

  const input = studioUpdateSchema.parse(req.body);

  if (Object.keys(input).length === 0) {
    throw new AppError("Please provide at least one field to update", 400);
  }

  const studio = await studios().findOne({ _id: id });

  if (!studio) {
    throw new AppError("Studio not found", 404);
  }

  if (studio.hostId !== req.user!.id) {
    throw new AppError("You can only update your own studios", 403);
  }

  const updated = await studios().findOneAndUpdate(
    {
      _id: id,
      hostId: req.user!.id,
    },
    {
      $set: {
        ...input,
        updatedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    },
  );

  if (!updated) {
    throw new AppError("Could not update studio", 500);
  }

  return sendResponse(res, {
    message: "Studio updated successfully",
    data: updated,
  });
});

// DELETE /api/studios/:id
export const deleteStudio = catchAsync(async (req, res) => {
  const id = toObjectId(req.params.id, "studio ID");

  const studio = await studios().findOne({ _id: id });

  if (!studio) {
    throw new AppError("Studio not found", 404);
  }

  if (studio.hostId !== req.user!.id) {
    throw new AppError("You can only delete your own studios", 403);
  }

  const confirmedBookings = await getDB()
    .collection("bookings")
    .countDocuments({
      studioId: id,
      status: "Confirmed",
    });

  if (confirmedBookings > 0) {
    throw new AppError(
      "This studio has confirmed bookings. Cancel or complete them before deleting.",
      409,
    );
  }

  // Keep booking history, but cancel pending requests.
  await getDB()
    .collection("bookings")
    .updateMany(
      {
        studioId: id,
        status: "Pending",
      },
      {
        $set: {
          status: "Cancelled",
          cancelledAt: new Date(),
          updatedAt: new Date(),
        },
      },
    );

  await Promise.all([
    studios().deleteOne({
      _id: id,
      hostId: req.user!.id,
    }),

    getDB().collection("wishlists").deleteMany({
      studioId: id,
    }),

    getDB().collection("reviews").deleteMany({
      studioId: id,
    }),
  ]);

  return sendResponse(res, {
    message: "Studio deleted successfully",
    data: {
      deleted: true,
    },
  });
});
