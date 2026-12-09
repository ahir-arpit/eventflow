import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { AuthenticatedRequest, requireOrgAuth } from "../middleware/auth";
import { removeUploadedFiles, uploadEventMedia } from "../middleware/upload";
import { Event } from "../models/Event";
import { createDefaultFormFields, createDefaultLandingConfig } from "../lib/defaults";
import { generateUniqueEventSlug } from "../lib/slug";

const router = Router();

router.use(requireOrgAuth);

const eventDetailsSchema = z
  .object({
    name: z.string().trim().min(3, "Event name must be at least 3 characters."),
    description: z
      .string()
      .trim()
      .min(10, "Event description must be at least 10 characters."),
    category: z.string().trim().min(2, "Event category is required."),
    date: z
      .string()
      .trim()
      .refine((val) => !Number.isNaN(Date.parse(val)), "Please enter a valid event date."),
    startTime: z
      .string()
      .trim()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Start time must be in HH:MM format."),
    endTime: z
      .string()
      .trim()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "End time must be in HH:MM format."),
    mode: z.enum(["OFFLINE", "ONLINE"]),
    venue: z.string().trim().min(3, "Venue or online meeting location is required."),
    organizerName: z.string().trim().min(2, "Organizer name is required."),
    organizerDetails: z
      .string()
      .trim()
      .min(5, "Organizer details must be at least 5 characters."),
    contactEmail: z.string().trim().email("Please enter a valid contact email.").toLowerCase(),
    contactPhone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s()]{7,20}$/, "Please enter a valid contact phone number."),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: "End time must be after start time.",
    path: ["endTime"],
  });

function getUploadedFilesMap(req: AuthenticatedRequest) {
  return (req.files || {}) as Record<string, Express.Multer.File[]>;
}

// List only events belonging to the authenticated organization
router.get("/", async (req: AuthenticatedRequest, res) => {
  try {
    const events = await Event.find({ organizationId: req.organizationId })
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ events });
  } catch (error) {
    console.error("List events error:", error);
    return res.status(500).json({ error: "Failed to fetch events." });
  }
});

// Create a new event (Module 3)
router.post("/", uploadEventMedia, async (req: AuthenticatedRequest, res) => {
  const files = getUploadedFilesMap(req);
  try {
    const parsed = eventDetailsSchema.safeParse(req.body);
    if (!parsed.success) {
      await removeUploadedFiles(files);
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || "Invalid event details.",
      });
    }

    const data = parsed.data;
    const bannerFile = files.banner?.[0];
    const logoFile = files.logo?.[0];
    const bannerUrl = bannerFile ? `/uploads/${bannerFile.filename}` : "";
    const logoUrl = logoFile ? `/uploads/${logoFile.filename}` : "";

    const slug = await generateUniqueEventSlug(data.name);

    const event = await Event.create({
      organizationId: req.organizationId,
      slug,
      name: data.name,
      description: data.description,
      category: data.category,
      date: new Date(data.date),
      startTime: data.startTime,
      endTime: data.endTime,
      mode: data.mode,
      venue: data.venue,
      organizerName: data.organizerName,
      organizerDetails: data.organizerDetails,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      bannerUrl,
      logoUrl,
      status: "DRAFT",
      landingConfig: createDefaultLandingConfig({
        name: data.name,
        description: data.description,
        bannerUrl,
        venue: data.venue,
        mode: data.mode,
        contactEmail: data.contactEmail,
        contactPhone: data.contactPhone,
      }),
      formFields: createDefaultFormFields(),
    });

    return res.status(201).json({ event });
  } catch (error) {
    await removeUploadedFiles(files);
    console.error("Create event error:", error);
    return res.status(500).json({ error: "Failed to create event." });
  }
});

// Fetch a single event with strict server-side ownership enforcement
router.get("/:id", async (req: AuthenticatedRequest, res) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ error: "Event not found." });
    }

    const event = await Event.findById(id).lean();
    if (!event) {
      return res.status(404).json({ error: "Event not found." });
    }

    if (String(event.organizationId) !== req.organizationId) {
      return res.status(403).json({
        error: "Forbidden: you can only access your own organization's events.",
      });
    }

    return res.json({ event });
  } catch (error) {
    console.error("Get event error:", error);
    return res.status(500).json({ error: "Failed to fetch event." });
  }
});

// Update basic event details & media (server-side ownership enforced)
router.put("/:id", uploadEventMedia, async (req: AuthenticatedRequest, res) => {
  const files = getUploadedFilesMap(req);
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      await removeUploadedFiles(files);
      return res.status(404).json({ error: "Event not found." });
    }

    const existing = await Event.findById(id);
    if (!existing) {
      await removeUploadedFiles(files);
      return res.status(404).json({ error: "Event not found." });
    }

    if (String(existing.organizationId) !== req.organizationId) {
      await removeUploadedFiles(files);
      return res.status(403).json({
        error: "Forbidden: you can only modify your own organization's events.",
      });
    }

    const parsed = eventDetailsSchema.safeParse(req.body);
    if (!parsed.success) {
      await removeUploadedFiles(files);
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || "Invalid event details.",
      });
    }

    const data = parsed.data;
    const bannerFile = files.banner?.[0];
    const logoFile = files.logo?.[0];

    existing.name = data.name;
    existing.description = data.description;
    existing.category = data.category;
    existing.date = new Date(data.date);
    existing.startTime = data.startTime;
    existing.endTime = data.endTime;
    existing.mode = data.mode;
    existing.venue = data.venue;
    existing.organizerName = data.organizerName;
    existing.organizerDetails = data.organizerDetails;
    existing.contactEmail = data.contactEmail;
    existing.contactPhone = data.contactPhone;

    if (bannerFile) {
      existing.bannerUrl = `/uploads/${bannerFile.filename}`;
    }
    if (logoFile) {
      existing.logoUrl = `/uploads/${logoFile.filename}`;
    }

    await existing.save();
    return res.json({ event: existing });
  } catch (error) {
    await removeUploadedFiles(files);
    console.error("Update event error:", error);
    return res.status(500).json({ error: "Failed to update event." });
  }
});

export default router;
