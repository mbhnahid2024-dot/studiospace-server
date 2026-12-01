import type { Db, MongoClient, Document } from "mongodb";
import { ObjectId } from "mongodb";

export interface DatabaseConnection {
  client: MongoClient;
  db: Db;
}

export const CATEGORIES = [
  "Photo Studio",
  "Film Stage",
  "Podcast Lounge",
  "Music Suite",
  "Art Workshop",
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface Studio extends Document {
  title: string;
  category: Category;
  hourlyRate: number;
  securityDeposit: number;
  maxCapacity: number;
  location: string;
  images: string[];
  amenities: string[];
  description: string;
  hostId: string;
  hostName: string;
  hostEmail: string;
  hostImage: string | null;
  averageRating: number;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export const BOOKING_STATUSES = [
  "Pending",
  "Confirmed",
  "Completed",
  "Cancelled",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface Booking extends Document {
  _id?: ObjectId;
  studioId: ObjectId;
  studioTitle: string;
  studioImage: string | null;
  studioLocation: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  hostId: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
  hours: number;
  hourlyRateSnapshot: number;
  securityDepositSnapshot: number;
  totalCost: number;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
  cancelledAt: Date | null;
}

export interface BookingSlot extends Document {
  _id?: ObjectId;
  studioId: ObjectId;
  bookingDate: string;
  hour: number;
  bookingId: ObjectId;
}

export interface Wishlist extends Document {
  userId: string;
  studioId: ObjectId;
  createdAt: Date;
}

export interface Review extends Document {
  studioId: ObjectId;
  userId: string;
  userName: string;
  userImage: string | null;
  rating: number;
  comment: string;
  createdAt: Date;
}
