import { MongoClient, type Db } from "mongodb";
import { env } from "./env.js";

let client: MongoClient;
let database: Db;

export const connectDB = async (): Promise<Db> => {
  try {
    client = new MongoClient(env.MONGODB_URI);

    await client.connect();

    database = client.db(env.DATABASE_NAME);

    // Studio indexes
    await database.collection("studios").createIndex({
      hostId: 1,
    });

    await database.collection("studios").createIndex({
      category: 1,
      location: 1,
    });

    await database.collection("studios").createIndex({
      createdAt: -1,
    });

    // Booking indexes
    await database.collection("bookings").createIndex({
      userId: 1,
      createdAt: -1,
    });

    await database.collection("bookings").createIndex({
      studioId: 1,
      bookingDate: 1,
    });

    // Booking slot-lock indexes
    await database.collection("bookingSlots").createIndex(
      {
        studioId: 1,
        bookingDate: 1,
        hour: 1,
      },
      {
        unique: true,
      },
    );

    await database.collection("bookingSlots").createIndex({
      bookingId: 1,
    });

    // Wishlist indexes
    await database.collection("wishlists").createIndex(
      {
        userId: 1,
        studioId: 1,
      },
      {
        unique: true,
      },
    );

    // Review indexes
    await database.collection("reviews").createIndex(
      {
        userId: 1,
        studioId: 1,
      },
      {
        unique: true,
      },
    );

    console.log("✅ MongoDB connected and indexes ensured");

    return database;
  } catch (error) {
    console.error("❌ MongoDB connection failed:", error);
    process.exit(1);
  }
};

export const getDB = (): Db => {
  if (!database) {
    throw new Error("Database is not connected. Call connectDB() first.");
  }

  return database;
};

export const getMongoClient = (): MongoClient => {
  if (!client) {
    throw new Error("MongoDB client is not connected.");
  }

  return client;
};
