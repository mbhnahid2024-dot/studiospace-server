import type { Express } from "express";
import authenticate from "../middleware/auth.js";
import { downloadBookingInvoice } from "../controllers/invoice.controller.js";

export const registerInvoiceRoutes = (app: Express): void => {
  app.get("/api/bookings/:id/invoice", authenticate, downloadBookingInvoice);
};
