import { app } from "./app";
import { connectDB } from "./config/db";
import { env } from "./config/env";

async function start() {
  try {
    await connectDB();
    console.log("Connected to MongoDB");
    app.listen(env.port, () => {
      console.log(`EventFlow backend running on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

start();
