import crypto from "crypto";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { AuthenticatedRequest, requireOrgAuth } from "../middleware/auth";
import {
  removeUploadedFiles,
  removeUploadedUrl,
  uploadEventMedia,
} from "../middleware/upload";
import { Event } from "../models/Event";
import { Registration } from "../models/Registration";
import { TicketCategory } from "../models/TicketCategory";
import { createDefaultFormFields, createDefaultLandingConfig } from "../lib/defaults";
import { generateUniqueEventSlug, slugify } from "../lib/slug";

const router = Router();

router.use(requireOrgAuth);

function isValidIsoDate(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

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
      .refine(isValidIsoDate, "Please enter a valid calendar date (YYYY-MM-DD)."),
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
    contactEmail: z
      .string()
      .trim()
      .email("Please enter a valid contact email.")
      .toLowerCase(),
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

function isSlugDuplicateError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: number; keyPattern?: Record<string, unknown> };
  return err.code === 11000 && Boolean(err.keyPattern?.slug);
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

    let slug = await generateUniqueEventSlug(data.name);
    let createdEvent = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        createdEvent = await Event.create({
          organizationId: req.organizationId,
          slug,
          name: data.name,
          description: data.description,
          category: data.category,
          date: new Date(`${data.date}T00:00:00.000Z`),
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
        break;
      } catch (err) {
        if (isSlugDuplicateError(err) && attempt < 2) {
          slug = `${slugify(data.name)}-${crypto.randomBytes(2).toString("hex")}`;
          continue;
        }
        throw err;
      }
    }

    return res.status(201).json({ event: createdEvent });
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
    const removeBanner = req.body.removeBanner === "true";
    const removeLogo = req.body.removeLogo === "true";

    const oldBannerUrl = existing.bannerUrl || "";
    const oldLogoUrl = existing.logoUrl || "";
    let bannerToDelete = "";
    let logoToDelete = "";

    existing.name = data.name;
    existing.description = data.description;
    existing.category = data.category;
    existing.date = new Date(`${data.date}T00:00:00.000Z`);
    existing.startTime = data.startTime;
    existing.endTime = data.endTime;
    existing.mode = data.mode;
    existing.venue = data.venue;
    existing.organizerName = data.organizerName;
    existing.organizerDetails = data.organizerDetails;
    existing.contactEmail = data.contactEmail;
    existing.contactPhone = data.contactPhone;

    if (bannerFile) {
      const nextBannerUrl = `/uploads/${bannerFile.filename}`;
      existing.bannerUrl = nextBannerUrl;
      if (oldBannerUrl) bannerToDelete = oldBannerUrl;
      if (existing.landingConfig?.hero && existing.landingConfig.hero.bannerUrl === oldBannerUrl) {
        existing.landingConfig.hero.bannerUrl = nextBannerUrl;
        existing.markModified("landingConfig");
      }
    } else if (removeBanner && oldBannerUrl) {
      existing.bannerUrl = "";
      bannerToDelete = oldBannerUrl;
      if (existing.landingConfig?.hero && existing.landingConfig.hero.bannerUrl === oldBannerUrl) {
        existing.landingConfig.hero.bannerUrl = undefined;
        existing.markModified("landingConfig");
      }
    }

    if (logoFile) {
      existing.logoUrl = `/uploads/${logoFile.filename}`;
      if (oldLogoUrl) logoToDelete = oldLogoUrl;
    } else if (removeLogo && oldLogoUrl) {
      existing.logoUrl = "";
      logoToDelete = oldLogoUrl;
    }

    await existing.save();

    if (bannerToDelete) await removeUploadedUrl(bannerToDelete);
    if (logoToDelete) await removeUploadedUrl(logoToDelete);

    return res.json({ event: existing });
  } catch (error) {
    await removeUploadedFiles(files);
    console.error("Update event error:", error);
    return res.status(500).json({ error: "Failed to update event." });
  }
});

// Delete an event and its dependent records/media (server-side ownership enforced)
router.delete("/:id", async (req: AuthenticatedRequest, res) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ error: "Event not found." });
    }

    const existing = await Event.findById(id);
    if (!existing) {
      return res.status(404).json({ error: "Event not found." });
    }

    if (String(existing.organizationId) !== req.organizationId) {
      return res.status(403).json({
        error: "Forbidden: you can only delete your own organization's events.",
      });
    }

    const urlsToRemove = new Set<string>();
    if (existing.bannerUrl) urlsToRemove.add(existing.bannerUrl);
    if (existing.logoUrl) urlsToRemove.add(existing.logoUrl);
    if (existing.landingConfig?.hero?.bannerUrl) {
      urlsToRemove.add(existing.landingConfig.hero.bannerUrl);
    }

    await Promise.all([
      Registration.deleteMany({ eventId: existing._id }),
      TicketCategory.deleteMany({ eventId: existing._id }),
      Event.deleteOne({ _id: existing._id }),
    ]);

    await Promise.all([...urlsToRemove].map((url) => removeUploadedUrl(url)));

    return res.json({ message: "Event deleted successfully." });
  } catch (error) {
    console.error("Delete event error:", error);
    return res.status(500).json({ error: "Failed to delete event." });
  }
});

export default router;
