import { getDB } from "../config/db.js";
import type { Booking, BookingStatus } from "../types/index.js";
import { bookingSchema } from "../validators/booking.validation.js";
import { AppError } from "../utils/AppError.js";
import catchAsync from "../utils/catchAsync.js";
import sendResponse from "../utils/sendResponse.js";
import { toObjectId } from "../utils/objectId.js";
import { isPastDate, isRealDate, toMinutes } from "../utils/time.js";

const bookings = () => getDB().collection<Booking>("bookings");

const bookingSlots = () => getDB().collection("bookingSlots");

const studios = () => getDB().collection("studios");

const loadBooking = async (id: string) => {
  const booking = await bookings().findOne({
    _id: toObjectId(id, "booking ID"),
  });

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  return booking;
};

// Create a new booking
export const createBooking = catchAsync(async (req, res) => {
  const user = req.user!;
  const input = bookingSchema.parse(req.body);

  if (!isRealDate(input.bookingDate)) {
    throw new AppError("Please choose a valid date", 422);
  }

  if (isPastDate(input.bookingDate)) {
    throw new AppError("You cannot book a date in the past", 422);
  }

  const startMinutes = toMinutes(input.startTime);
  const endMinutes = toMinutes(input.endTime);

  if (endMinutes <= startMinutes) {
    throw new AppError("End time must be later than start time", 422);
  }

  const studioId = toObjectId(input.studioId, "studio ID");

  const studio = await studios().findOne({ _id: studioId });

  if (!studio) {
    throw new AppError("Studio not found", 404);
  }

  if (studio.hostId === user.id) {
    throw new AppError("You cannot book your own studio", 403);
  }

  // Check overlap with confirmed bookings
  const conflict = await bookings().findOne({
    studioId,
    bookingDate: input.bookingDate,
    status: "Confirmed",
    startMinutes: { $lt: endMinutes },
    endMinutes: { $gt: startMinutes },
  });

  if (conflict) {
    throw new AppError(
      `This studio is already booked from ${conflict.startTime} to ${conflict.endTime}`,
      409,
    );
  }

  // Prevent the same customer from creating overlapping active bookings
  const myOverlap = await bookings().findOne({
    studioId,
    customerId: user.id,
    bookingDate: input.bookingDate,
    status: { $in: ["Pending", "Confirmed"] },
    startMinutes: { $lt: endMinutes },
    endMinutes: { $gt: startMinutes },
  });

  if (myOverlap) {
    throw new AppError(
      "You already have an active booking request for this time",
      409,
    );
  }

  const hours = (endMinutes - startMinutes) / 60;
  const now = new Date();

  // Calculate rental charge plus security deposit
  const rentalCost = hours * studio.hourlyRate;
  const totalCost =
    Math.round((rentalCost + studio.securityDeposit) * 100) / 100;

  const doc: Booking = {
    studioId,
    studioTitle: studio.title,
    studioImage: studio.images?.[0] ?? null,
    studioLocation: studio.location,

    customerId: user.id,
    customerName: user.name ?? user.email,
    customerEmail: user.email,

    hostId: studio.hostId,

    bookingDate: input.bookingDate,
    startTime: input.startTime,
    endTime: input.endTime,

    startMinutes,
    endMinutes,
    hours,

    hourlyRateSnapshot: studio.hourlyRate,
    securityDepositSnapshot: studio.securityDeposit,

    totalCost,

    status: "Pending",

    createdAt: now,
    updatedAt: now,
    cancelledAt: null,
  };

  const result = await bookings().insertOne(doc);

  return sendResponse(res, {
    statusCode: 201,
    message: "Booking created successfully",
    data: {
      _id: result.insertedId,
      ...doc,
    },
  });
});

// Customer bookings
export const myBookings = catchAsync(async (req, res) => {
  const items = await bookings()
    .find({ customerId: req.user!.id })
    .sort({ createdAt: -1 })
    .toArray();

  return sendResponse(res, {
    message: "Your bookings retrieved successfully",
    data: items,
  });
});

// Bookings received by the studio host
export const hostBookings = catchAsync(async (req, res) => {
  const items = await bookings()
    .find({ hostId: req.user!.id })
    .sort({ createdAt: -1 })
    .toArray();

  return sendResponse(res, {
    message: "Host bookings retrieved successfully",
    data: items,
  });
});

// Get one booking
export const getBooking = catchAsync(async (req, res) => {
  const booking = await loadBooking(req.params.id);

  if (booking.customerId !== req.user!.id && booking.hostId !== req.user!.id) {
    throw new AppError("You cannot access this booking", 403);
  }

  return sendResponse(res, {
    message: "Booking retrieved successfully",
    data: booking,
  });
});

// Public studio availability
export const studioAvailability = catchAsync(async (req, res) => {
  const date = String(req.query.date ?? "");

  if (!isRealDate(date)) {
    throw new AppError("Provide a valid date using YYYY-MM-DD", 422);
  }

  const studioId = toObjectId(req.params.id, "studio ID");

  const rows = await bookings()
    .find({
      studioId,
      bookingDate: date,
      status: "Confirmed",
    })
    .project({
      startTime: 1,
      endTime: 1,
      startMinutes: 1,
      endMinutes: 1,
      _id: 0,
    })
    .toArray();

  return sendResponse(res, {
    message: "Studio availability retrieved successfully",
    data: rows,
  });
});

// Cancel a booking
export const cancelBooking = catchAsync(async (req, res) => {
  const user = req.user!;
  const booking = await loadBooking(req.params.id);

  const isCustomer = booking.customerId === user.id;
  const isHost = booking.hostId === user.id;

  if (!isCustomer && !isHost) {
    throw new AppError("You cannot cancel someone else's booking", 403);
  }

  const cancellable: BookingStatus[] = isHost
    ? ["Pending", "Confirmed"]
    : ["Pending"];

  if (!cancellable.includes(booking.status)) {
    throw new AppError(`A ${booking.status} booking cannot be cancelled`, 409);
  }

  const now = new Date();

  const updated = await bookings().findOneAndUpdate(
    {
      _id: booking._id!,
      status: booking.status,
    },
    {
      $set: {
        status: "Cancelled",
        cancelledAt: now,
        updatedAt: now,
      },
    },
    { returnDocument: "after" },
  );

  if (!updated) {
    throw new AppError("Booking status changed. Please refresh", 409);
  }

  // Release any confirmed hourly locks
  await bookingSlots().deleteMany({
    bookingId: booking._id!,
  });

  return sendResponse(res, {
    message: "Booking cancelled successfully",
    data: updated,
  });
});

// Host confirms a booking with concurrency-safe slot locking
export const confirmBooking = catchAsync(async (req, res) => {
  const booking = await loadBooking(req.params.id);

  if (booking.hostId !== req.user!.id) {
    throw new AppError("Only the studio host can confirm this booking", 403);
  }

  if (booking.status !== "Pending") {
    throw new AppError("Only pending bookings can be confirmed", 409);
  }

  // Atomically claim this booking.
  // Only one simultaneous request can claim it.
  const claimed = await bookings().findOneAndUpdate(
    {
      _id: booking._id!,
      status: "Pending",
      confirmingAt: { $exists: false },
    },
    {
      $set: {
        confirmingAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    },
  );

  if (!claimed) {
    throw new AppError(
      "This booking is already being confirmed or its status has changed",
      409,
    );
  }

  const slots = [];

  for (
    let hour = booking.startMinutes / 60;
    hour < booking.endMinutes / 60;
    hour++
  ) {
    slots.push({
      studioId: booking.studioId,
      bookingDate: booking.bookingDate,
      hour,
      bookingId: booking._id!,
    });
  }

  try {
    // Unique MongoDB index protects against overlapping bookings
    await bookingSlots().insertMany(slots, { ordered: true });

    // Confirm the booking and remove the temporary claim
    const updated = await bookings().findOneAndUpdate(
      {
        _id: booking._id!,
        status: "Pending",
        confirmingAt: { $exists: true },
      },
      {
        $set: {
          status: "Confirmed",
          updatedAt: new Date(),
        },
        $unset: {
          confirmingAt: "",
        },
      },
      {
        returnDocument: "after",
      },
    );

    if (!updated) {
      throw new AppError("Booking status changed during confirmation", 409);
    }

    return sendResponse(res, {
      message: "Booking confirmed successfully",
      data: updated,
    });
  } catch (error) {
    // Remove only this booking's locks
    await bookingSlots().deleteMany({
      bookingId: booking._id!,
    });

    // Release this booking's temporary claim
    await bookings().updateOne(
      {
        _id: booking._id!,
      },
      {
        $unset: {
          confirmingAt: "",
        },
      },
    );

    if ((error as { code?: number }).code === 11000) {
      throw new AppError(
        "Another booking has already been confirmed for an overlapping time",
        409,
      );
    }

    throw error;
  }
});

// Host completes a confirmed booking
export const completeBooking = catchAsync(async (req, res) => {
  const booking = await loadBooking(req.params.id);

  if (booking.hostId !== req.user!.id) {
    throw new AppError("Only the studio host can complete this booking", 403);
  }

  const updated = await bookings().findOneAndUpdate(
    {
      _id: booking._id!,
      status: "Confirmed",
    },
    {
      $set: {
        status: "Completed",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );

  if (!updated) {
    throw new AppError("Only confirmed bookings can be completed", 409);
  }

  return sendResponse(res, {
    message: "Booking completed successfully",
    data: updated,
  });
});
