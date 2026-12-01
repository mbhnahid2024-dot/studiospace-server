import type { Db, MongoClient, Document } from "mongodb";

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
