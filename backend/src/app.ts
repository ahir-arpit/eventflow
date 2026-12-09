import path from "path";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { env } from "./config/env";

export const app = express();

app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use("/uploads", express.static(path.resolve(__dirname, "..", "uploads")));

app.get("/api/health", async (_req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ status: "error", database: "disconnected" });
    }
    await mongoose.connection.db?.admin().ping();
    return res.json({ status: "ok", database: "mongodb" });
  } catch (error) {
    console.error("Health check error:", error);
    return res.status(500).json({ status: "error" });
  }
});
