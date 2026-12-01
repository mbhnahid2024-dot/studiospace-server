import { connectDB, getMongoClient } from "./config/db.js";

const start = async (): Promise<void> => {
  try {
    await connectDB();

    console.log("✅ Step 2 check passed");

    await getMongoClient().close();

    process.exit(0);
  } catch (error) {
    console.error("❌ Step 2 check failed:", error);
    process.exit(1);
  }
};

start();
