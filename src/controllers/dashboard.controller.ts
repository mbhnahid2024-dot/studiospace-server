import { getDB } from "../config/db.js";
import type { Booking, Studio } from "../types/index.js";
import { AppError } from "../utils/AppError.js";
import catchAsync from "../utils/catchAsync.js";
import sendResponse from "../utils/sendResponse.js";

const bookings = () => getDB().collection<Booking>("bookings");
const studios = () => getDB().collection<Studio>("studios");

export const getDashboardStats = catchAsync(async (req, res) => {
  const userId = req.user!.id;

  // Customer booking statistics
  const [
    totalBookings,
    pendingBookings,
    confirmedBookings,
    completedBookings,
    cancelledBookings,
    wishlistCount,
    hostedStudios,
    hostPendingBookings,
    hostConfirmedBookings,
    hostCompletedBookings,
  ] = await Promise.all([
    bookings().countDocuments({ customerId: userId }),
    bookings().countDocuments({ customerId: userId, status: "Pending" }),
    bookings().countDocuments({ customerId: userId, status: "Confirmed" }),
    bookings().countDocuments({ customerId: userId, status: "Completed" }),
    bookings().countDocuments({ customerId: userId, status: "Cancelled" }),

    getDB().collection("wishlists").countDocuments({ userId }),

    studios().countDocuments({ hostId: userId }),
    bookings().countDocuments({ hostId: userId, status: "Pending" }),
    bookings().countDocuments({ hostId: userId, status: "Confirmed" }),
    bookings().countDocuments({ hostId: userId, status: "Completed" }),
  ]);

  const revenueResult = await bookings()
    .aggregate<{ totalRevenue: number }>([
      {
        $match: {
          hostId: userId,
          status: { $in: ["Confirmed", "Completed"] },
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalCost" },
        },
      },
    ])
    .toArray();

  const totalRevenue = revenueResult[0]?.totalRevenue ?? 0;

  return sendResponse(res, {
    message: "Dashboard statistics retrieved successfully",
    data: {
      customer: {
        totalBookings,
        pendingBookings,
        confirmedBookings,
        completedBookings,
        cancelledBookings,
        wishlistCount,
      },
      host: {
        totalStudios: hostedStudios,
        pendingBookings: hostPendingBookings,
        confirmedBookings: hostConfirmedBookings,
        completedBookings: hostCompletedBookings,
        totalRevenue,
      },
    },
  });
});
