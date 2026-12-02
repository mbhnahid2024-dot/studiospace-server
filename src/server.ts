import { connectDB, getMongoClient } from "./config/db.js";
import { env } from "./config/env.js";
import { createAuth } from "./config/auth.js";
import { createApp } from "./application.js";

const startServer = async (): Promise<void> => {
  try {
    // Step 1: Connect MongoDB
    await connectDB();

    // Step 2: Initialize Better Auth
    const auth = createAuth();

    // Step 3: Create Express application
    const app = createApp(auth);

    // Step 4: Start server
    const server = app.listen(env.PORT, () => {
      console.log(`🚀 StudioSpace server running on port ${env.PORT}`);
      console.log(`🌐 Health check: http://localhost:${env.PORT}/api/health`);
      console.log(`🔐 Auth API: http://localhost:${env.PORT}/api/auth`);
    });

    // Graceful shutdown
    const shutdown = async (): Promise<void> => {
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
  } catch (error) {
    console.error("❌ Server startup failed:", error);
    process.exit(1);
  }
};

void startServer();
