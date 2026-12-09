import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Organization } from "../models/Organization";
import {
  AuthenticatedRequest,
  clearAuthCookie,
  requireOrgAuth,
  serializeOrganization,
  setAuthCookie,
  signOrgToken,
} from "../middleware/auth";
import { removeUploadedFile, uploadSingleImage } from "../middleware/upload";

const router = Router();

const signupSchema = z.object({
  name: z.string().trim().min(2, "Organization name must be at least 2 characters."),
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{7,20}$/, "Please enter a valid phone number."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters."),
});

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  password: z.string().min(1, "Password is required."),
});

router.post("/signup", uploadSingleImage("logo"), async (req, res) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      await removeUploadedFile(req.file?.path);
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || "Invalid signup details.",
      });
    }

    const { name, email, phone, password, description } = parsed.data;

    const existing = await Organization.findOne({ email });
    if (existing) {
      await removeUploadedFile(req.file?.path);
      return res.status(409).json({
        error: "An organization with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const logoUrl = req.file ? `/uploads/${req.file.filename}` : "";

    const organization = await Organization.create({
      name,
      email,
      phone,
      passwordHash,
      logoUrl,
      description,
    });

    const token = signOrgToken(String(organization._id));
    setAuthCookie(res, token);

    return res.status(201).json({
      organization: serializeOrganization(organization),
    });
  } catch (error) {
    await removeUploadedFile(req.file?.path);
    console.error("Signup error:", error);
    return res.status(500).json({ error: "Failed to create organization account." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || "Invalid login credentials.",
      });
    }

    const { email, password } = parsed.data;

    const organization = await Organization.findOne({ email });
    if (!organization) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    if (!organization.isActive) {
      return res.status(403).json({
        error: "This organization account has been deactivated.",
      });
    }

    const passwordMatches = await bcrypt.compare(password, organization.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = signOrgToken(String(organization._id));
    setAuthCookie(res, token);

    return res.json({
      organization: serializeOrganization(organization),
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ error: "Failed to log in." });
  }
});

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  return res.json({ message: "Logged out successfully." });
});

router.get("/me", requireOrgAuth, (req: AuthenticatedRequest, res) => {
  if (!req.organization) {
    return res.status(401).json({ error: "Authentication required." });
  }
  return res.json({
    organization: serializeOrganization(req.organization),
  });
});

export default router;
