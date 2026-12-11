import dotenv from "dotenv";

dotenv.config();

const isProduction = process.env.NODE_ENV === "production";
const rawJwtSecret = process.env.JWT_SECRET?.trim() || "";

if (isProduction && rawJwtSecret.length < 16) {
  throw new Error("JWT_SECRET must be set (at least 16 characters) in production.");
}

export const env = {
  isProduction,
  port: Number(process.env.PORT || 5000),
  mongodbUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/eventflow",
  jwtSecret: rawJwtSecret || "dev-secret-change-me",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  smtpHost: process.env.SMTP_HOST || "",
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: process.env.SMTP_USER || "",
  smtpPass: process.env.SMTP_PASS || "",
  smtpFrom: process.env.SMTP_FROM || "EventFlow <noreply@eventflow.local>",
  resendApiKey: (process.env.RESEND_API_KEY || "").trim(),
  resendFrom: (process.env.RESEND_FROM || "").trim(),
  adminEmail: (process.env.ADMIN_EMAIL || (isProduction ? "" : "admin@eventflow.local")).trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || (isProduction ? "" : "Admin@123456"),
};
