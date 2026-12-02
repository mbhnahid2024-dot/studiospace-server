import type { Express, Request, Response } from "express";
import { connectDB, getMongoClient } from "./config/db.js";
import { env } from "./config/env.js";
import { createAuth } from "./config/auth.js";
import { createApp } from "./application.js";

let appPromise: Promise<Express> | null = null;

const getApp = (): Promise<Express> => {
  if (!appPromise) {
    appPromise = (async () => {
      await connectDB();
      const auth = createAuth();
      return createApp(auth) as Express;
    })();
  }
  return appPromise;
};

// Vercel (serverless) entry point
export default async function handler(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const app = await getApp();
    app(req, res);
  } catch (error) {
    appPromise = null; // allow retry on next request
    console.error("❌ Server initialization failed:", error);
    res.status(500).json({
      success: false,
      message: "Server initialization failed",
    });
  }
}

// Local development / traditional hosting only
if (!process.env.VERCEL) {
  getApp()
    .then((app) => {
      const server = app.listen(env.PORT, () => {
        console.log(`🚀 StudioSpace server running on port ${env.PORT}`);
        console.log(`🌐 Health check: http://localhost:${env.PORT}/api/health`);
        console.log(`🔐 Auth API: http://localhost:${env.PORT}/api/auth`);
      });

      const shutdown = (): void => {
        console.log("Shutting down server...");
        server.close(async () => {
          try {
            await getMongoClient().close();
            console.log("MongoDB connection closed");
            process.exit(0);
          } catch (error) {
            console.error("Error closing MongoDB connection:", error);
            process.exit(1);
          }
        });
      };

      process.on("SIGINT", shutdown);
      process.on("SIGTERM", shutdown);
    })
    .catch((error) => {
      console.error("❌ Server startup failed:", error);
      process.exit(1);
    });
}
