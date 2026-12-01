import { z } from "zod";
import { CATEGORIES } from "../types/index.js";

export const studioSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(100),

  category: z.enum(CATEGORIES),

  hourlyRate: z.coerce
    .number()
    .positive("Hourly rate must be greater than 0")
    .max(10000),

  securityDeposit: z.coerce
    .number()
    .min(0, "Deposit cannot be negative")
    .max(100000),

  maxCapacity: z.coerce
    .number()
    .int()
    .min(1, "Capacity must be at least 1")
    .max(500),

  location: z.string().trim().min(3, "Location is required").max(200),

  images: z.array(z.string().url()).min(1, "Add at least one image").max(6),

  amenities: z.array(z.string().trim().min(1).max(40)).max(20).default([]),

  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters")
    .max(3000),
});

export const studioUpdateSchema = studioSchema.partial();

export const studioListQuery = z.object({
  q: z.string().trim().optional(),

  category: z.enum(CATEGORIES).optional(),

  location: z.string().trim().optional(),

  minPrice: z.coerce.number().min(0).optional(),

  maxPrice: z.coerce.number().min(0).optional(),

  capacity: z.coerce.number().int().min(1).optional(),

  amenities: z.string().optional(),

  sort: z
    .enum(["newest", "price_asc", "price_desc", "rating"])
    .default("newest"),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(24).default(9),
});
