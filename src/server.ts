import app from "./app.js";
import { connectDB, getMongoClient } from "./config/db.js";
import { env } from "./config/env.js";

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    const server = app.listen(env.PORT, () => {
      console.log(`🚀 StudioSpace server running on port ${env.PORT}`);
      console.log(`🌐 Health check: http://localhost:${env.PORT}/api/health`);
    });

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
