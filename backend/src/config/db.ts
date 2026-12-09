import mongoose from "mongoose";
import { env } from "./env";

export async function connectDB(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }
  await mongoose.connect(env.mongodbUri);
}
