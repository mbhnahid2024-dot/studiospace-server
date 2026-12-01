import { z } from "zod";

export const bookingSchema = z.object({
  studioId: z.string().min(1, "Studio ID is required"),

  bookingDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),

  startTime: z
    .string()
    .regex(
      /^([01]\d|2[0-3]):00$/,
      "Start time must be a whole hour (e.g. 09:00)",
    ),

  endTime: z
    .string()
    .regex(
      /^(0[1-9]|1\d|2[0-3]|24):00$/,
      "End time must be a whole hour (e.g. 12:00)",
    ),
});
