import crypto from "crypto";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { env } from "../config/env";
import {
  AdminAuthenticatedRequest,
  clearAdminCookie,
  requireAdminAuth,
  setAdminCookie,
  signAdminToken,
} from "../middleware/auth";
import { Organization } from "../models/Organization";
import { Event } from "../models/Event";
import { Registration } from "../models/Registration";

const router = Router();

const adminLoginSchema = z.object({
  email: z.string().trim().email("Please enter a valid admin email.").toLowerCase(),
  password: z.string().min(1, "Password is required."),
});

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

router.post("/login", (req, res) => {
  if (!env.adminEmail || !env.adminPassword) {
    return res.status(503).json({
      error: "Admin credentials are not configured on the server.",
    });
  }

  const parsed = adminLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || "Invalid admin login credentials.",
    });
  }

  const { email, password } = parsed.data;
  const emailOk = timingSafeMatch(email, env.adminEmail);
  const passOk = timingSafeMatch(password, env.adminPassword);

  if (!emailOk || !passOk) {
    return res.status(401).json({ error: "Invalid admin email or password." });
  }

  const token = signAdminToken(env.adminEmail);
  setAdminCookie(res, token);

  return res.json({ admin: { email: env.adminEmail } });
});

router.post("/logout", (_req, res) => {
  clearAdminCookie(res);
  return res.json({ message: "Admin logged out successfully." });
});

router.get("/me", requireAdminAuth, (req: AdminAuthenticatedRequest, res) => {
  return res.json({ admin: { email: req.adminEmail } });
});

// Platform-wide overview: all organizations, all events, and total registrations
router.get("/overview", requireAdminAuth, async (_req, res) => {
  try {
    const [organizations, events, totalRegistrations] = await Promise.all([
      Organization.find()
        .select("-passwordHash")
        .sort({ createdAt: -1 })
        .lean(),
      Event.find()
        .sort({ createdAt: -1 })
        .populate("organizationId", "name email isActive")
        .select(
          "name slug category date mode venue status isTakenDown takenDownReason totalRegistered maxCapacity organizationId createdAt"
        )
        .lean(),
      Registration.countDocuments(),
    ]);

    const eventCountByOrg = new Map<string, number>();
    for (const ev of events) {
      const orgRef = ev.organizationId as unknown as { _id?: unknown } | null;
      const orgId = orgRef?._id ? String(orgRef._id) : String(ev.organizationId);
      eventCountByOrg.set(orgId, (eventCountByOrg.get(orgId) || 0) + 1);
    }

    return res.json({
      stats: {
        totalOrganizations: organizations.length,
        totalEvents: events.length,
        totalRegistrations,
      },
      organizations: organizations.map((org) => ({
        id: String(org._id),
        name: org.name,
        email: org.email,
        phone: org.phone,
        isActive: org.isActive,
        eventCount: eventCountByOrg.get(String(org._id)) || 0,
        createdAt: org.createdAt,
      })),
      events: events.map((ev) => {
        const org = ev.organizationId as unknown as {
          _id?: unknown;
          name?: string;
          email?: string;
          isActive?: boolean;
        } | null;
        return {
          id: String(ev._id),
          name: ev.name,
          slug: ev.slug,
          category: ev.category,
          date: ev.date,
          mode: ev.mode,
          venue: ev.venue,
          status: ev.status,
          isTakenDown: Boolean(ev.isTakenDown),
          takenDownReason: ev.takenDownReason || "",
          totalRegistered: ev.totalRegistered || 0,
          maxCapacity: ev.maxCapacity ?? null,
          organizationName: org?.name || "Unknown Organization",
          organizationEmail: org?.email || "",
          organizationActive: org?.isActive ?? true,
          createdAt: ev.createdAt,
        };
      }),
    });
  } catch (error) {
    console.error("Admin overview error:", error);
    return res.status(500).json({ error: "Failed to load admin overview." });
  }
});

// Activate or deactivate an organization
router.patch(
  "/organizations/:id/status",
  requireAdminAuth,
  async (req, res) => {
    try {
      const id = String(req.params.id);
      if (!mongoose.isValidObjectId(id)) {
        return res.status(404).json({ error: "Organization not found." });
      }

      const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "isActive boolean is required." });
      }

      const org = await Organization.findByIdAndUpdate(
        id,
        { isActive: parsed.data.isActive },
        { new: true }
      ).select("-passwordHash");

      if (!org) {
        return res.status(404).json({ error: "Organization not found." });
      }

      return res.json({
        organization: {
          id: String(org._id),
          name: org.name,
          email: org.email,
          isActive: org.isActive,
        },
      });
    } catch (error) {
      console.error("Admin update org status error:", error);
      return res.status(500).json({ error: "Failed to update organization status." });
    }
  }
);

// Take down or restore a reported/inappropriate event
router.patch("/events/:id/takedown", requireAdminAuth, async (req, res) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ error: "Event not found." });
    }

    const parsed = z
      .object({
        isTakenDown: z.boolean(),
        reason: z.string().trim().max(300).optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid takedown payload." });
    }

    const existing = await Event.findById(id);
    if (!existing) {
      return res.status(404).json({ error: "Event not found." });
    }

    existing.isTakenDown = parsed.data.isTakenDown;
    if (parsed.data.isTakenDown) {
      existing.status = "CANCELLED";
      existing.takenDownReason =
        parsed.data.reason || "Taken down by platform administrator.";
    } else {
      existing.takenDownReason = "";
      existing.status = "DRAFT";
    }

    await existing.save();

    return res.json({
      event: {
        id: String(existing._id),
        status: existing.status,
        isTakenDown: existing.isTakenDown,
        takenDownReason: existing.takenDownReason,
      },
    });
  } catch (error) {
    console.error("Admin takedown event error:", error);
    return res.status(500).json({ error: "Failed to update event takedown status." });
  }
});

export default router;
