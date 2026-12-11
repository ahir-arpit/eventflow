import path from "path";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { env } from "./config/env";
import authRoutes from "./routes/auth";
import adminRoutes from "./routes/admin";
import dashboardRoutes from "./routes/dashboard";
import eventRoutes from "./routes/events";
import publicEventRoutes from "./routes/publicEvents";
import uploadRoutes from "./routes/uploads";

export const app = express();

if (env.isProduction) {
  app.set("trust proxy", 1);
}

const allowedOrigins = new Set(
  env.frontendUrl
    .split(",")
    .map((u) => u.trim().replace(/\/+$/, ""))
    .filter(Boolean)
);
if (!env.isProduction) {
  allowedOrigins.add("http://localhost:5173");
  allowedOrigins.add("http://127.0.0.1:5173");
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      console.warn(
        "CORS blocked origin:",
        origin,
        "Allowed origins:",
        Array.from(allowedOrigins)
      );
      callback(new Error("Origin not allowed by CORS."));
    },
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

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/public/events", publicEventRoutes);
app.use("/api/uploads", uploadRoutes);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "An unexpected server error occurred." });
});
