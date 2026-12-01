import type { Express } from "express";

import authenticate from "../middleware/auth.js";

import {
  createBooking,
  myBookings,
  hostBookings,
  getBooking,
  studioAvailability,
  cancelBooking,
  confirmBooking,
  completeBooking,
} from "../controllers/booking.controller.js";

export const registerBookingRoutes = (app: Express): void => {
  // Public studio availability
  app.get("/api/studios/:id/availability", studioAvailability);

  // Customer booking routes
  app.post("/api/bookings", authenticate, createBooking);

  app.get("/api/my-bookings", authenticate, myBookings);

  // Host booking routes
  app.get("/api/host-bookings", authenticate, hostBookings);

  // Individual booking
  app.get("/api/bookings/:id", authenticate, getBooking);

  // Booking status management
  app.patch("/api/bookings/:id/cancel", authenticate, cancelBooking);

  app.patch("/api/bookings/:id/confirm", authenticate, confirmBooking);

  app.patch("/api/bookings/:id/complete", authenticate, completeBooking);
};
