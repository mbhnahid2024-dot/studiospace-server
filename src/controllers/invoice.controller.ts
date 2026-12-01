import type { Request, Response } from "express";
import { getDB } from "../config/db.js";
import type { Booking } from "../types/index.js";
import { AppError } from "../utils/AppError.js";
import catchAsync from "../utils/catchAsync.js";
import { toObjectId } from "../utils/objectId.js";
import { generateInvoice } from "../utils/generateInvoice.js";

export const downloadBookingInvoice = catchAsync(
  async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      throw new AppError("Authentication required", 401);
    }

    const bookingId = toObjectId(req.params.id, "Booking ID");

    const booking = await getDB()
      .collection<Booking>("bookings")
      .findOne({ _id: bookingId });

    if (!booking) {
      throw new AppError("Booking not found", 404);
    }

    const isCustomer = booking.customerId === userId;
    const isHost = booking.hostId === userId;

    if (!isCustomer && !isHost) {
      throw new AppError(
        "You are not authorized to download this invoice",
        403,
      );
    }

    const invoice = generateInvoice(booking);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="studiospace-invoice-${bookingId}.pdf"`,
    );

    invoice.pipe(res);
    invoice.end();
  },
);
