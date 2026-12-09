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
import { computeEventAvailability } from "../lib/availability";
import { generateUniqueEventSlug, slugify } from "../lib/slug";
import type { LandingConfig } from "../types/event";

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

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a valid 6-digit hex code.");

const landingSectionSchema = z.object({
  id: z.string().trim().min(1),
  type: z.enum([
    "about",
    "schedule",
    "speakers",
    "sponsors",
    "venue",
    "faqs",
    "contact",
  ]),
  title: z.string().trim().min(1, "Section title is required.").max(100),
  enabled: z.boolean(),
  content: z.string().optional(),
  items: z
    .array(
      z.object({
        time: z.string().trim().min(1, "Schedule time is required."),
        title: z.string().trim().min(1, "Schedule title is required."),
        description: z.string().optional(),
      })
    )
    .optional(),
  speakers: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Speaker name is required."),
        role: z.string().trim().min(1, "Speaker role is required."),
        bio: z.string().optional(),
        imageUrl: z.string().optional(),
      })
    )
    .optional(),
  sponsors: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Sponsor name is required."),
        tier: z.string().optional(),
        logoUrl: z.string().optional(),
      })
    )
    .optional(),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(1, "FAQ question is required."),
        answer: z.string().trim().min(1, "FAQ answer is required."),
      })
    )
    .optional(),
  contactEmail: z.string().optional(),
  contactPhone: z.string().optional(),
  contactNote: z.string().optional(),
});

const landingConfigSchema = z.object({
  templateId: z.literal("classic"),
  hero: z.object({
    heading: z.string().trim().min(3, "Hero heading must be at least 3 characters.").max(160),
    subheading: z.string().trim().min(10, "Hero description must be at least 10 characters.").max(2000),
    bannerUrl: z.string().optional(),
    highlights: z.array(z.string().trim().min(1)).max(12),
  }),
  theme: z.object({
    primaryColor: hexColorSchema,
    backgroundColor: hexColorSchema,
    surfaceColor: hexColorSchema,
    textColor: hexColorSchema,
    fontFamily: z.enum(["sans", "serif", "mono"]),
  }),
  sections: z.array(landingSectionSchema),
});

const formFieldSchema = z
  .object({
    id: z.string().trim().min(1, "Field ID is required."),
    label: z.string().trim().min(1, "Field label is required.").max(120),
    type: z.enum([
      "short_text",
      "long_text",
      "email",
      "phone",
      "number",
      "dropdown",
      "radio",
      "checkbox",
      "date",
    ]),
    required: z.boolean(),
    placeholder: z.string().trim().max(160).optional(),
    options: z.array(z.string().trim().min(1, "Option text cannot be empty.")).optional(),
  })
  .superRefine((field, ctx) => {
    if (
      (field.type === "dropdown" ||
        field.type === "radio" ||
        field.type === "checkbox") &&
      (!field.options || field.options.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `"${field.label}" requires at least one option.`,
      });
    }
  });

const formFieldsListSchema = z
  .array(formFieldSchema)
  .min(1, "Registration form must contain at least one field.")
  .refine(
    (fields) => new Set(fields.map((f) => f.id)).size === fields.length,
    "Form field IDs must be unique."
  );

const ticketCategoryInputSchema = z.object({
  id: z.string().trim().optional(),
  name: z.string().trim().min(1, "Ticket category name is required.").max(80),
  description: z.string().trim().max(240).optional(),
  quantity: z.coerce
    .number()
    .int("Seat quantity must be a whole number.")
    .min(1, "Seat quantity must be at least 1."),
});

const ticketSettingsSchema = z.object({
  maxCapacity: z
    .union([
      z.null(),
      z.coerce
        .number()
        .int("Maximum registration limit must be a whole number.")
        .min(1, "Maximum registration limit must be at least 1."),
    ])
    .optional()
    .default(null),
  registrationStart: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine(
      (val) => !val || isValidIsoDate(val),
      "Registration start date must be a valid YYYY-MM-DD date."
    ),
  registrationEnd: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine(
      (val) => !val || isValidIsoDate(val),
      "Registration end date must be a valid YYYY-MM-DD date."
    ),
  categories: z
    .array(ticketCategoryInputSchema)
    .min(1, "At least one ticket category is required.")
    .refine(
      (cats) =>
        new Set(cats.map((c) => c.name.toLowerCase())).size === cats.length,
      "Ticket category names must be unique."
    ),
});

const statusUpdateSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "CLOSED", "CANCELLED"]),
});

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildRegistrationFilter(
  eventId: mongoose.Types.ObjectId,
  query: Record<string, unknown>
): { filter: Record<string, unknown>; error?: string } {
  const filter: Record<string, unknown> = { eventId };

  const search = typeof query.search === "string" ? query.search.trim() : "";
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { participantName: regex },
      { participantEmail: regex },
      { participantPhone: regex },
    ];
  }

  const categoryId =
    typeof query.categoryId === "string" ? query.categoryId.trim() : "";
  if (categoryId) {
    if (!mongoose.isValidObjectId(categoryId)) {
      return { filter, error: "Invalid ticket category filter." };
    }
    filter.ticketCategoryId = new mongoose.Types.ObjectId(categoryId);
  }

  const dateFrom = typeof query.dateFrom === "string" ? query.dateFrom.trim() : "";
  const dateTo = typeof query.dateTo === "string" ? query.dateTo.trim() : "";
  if ((dateFrom && !isValidIsoDate(dateFrom)) || (dateTo && !isValidIsoDate(dateTo))) {
    return { filter, error: "Registration date filter must use YYYY-MM-DD format." };
  }

  if (dateFrom || dateTo) {
    const range: Record<string, Date> = {};
    if (dateFrom) range.$gte = new Date(`${dateFrom}T00:00:00.000Z`);
    if (dateTo) range.$lte = new Date(`${dateTo}T23:59:59.999Z`);
    filter.createdAt = range;
  }

  return { filter };
}

function escapeCsvCell(raw: unknown): string {
  const str = Array.isArray(raw)
    ? raw.join("; ")
    : raw === null || raw === undefined
      ? ""
      : String(raw);
  // Prevent CSV formula injection when opened in Excel/Sheets
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function collectLandingUploadUrls(config?: LandingConfig): Set<string> {
  const urls = new Set<string>();
  if (!config) return urls;
  if (config.hero?.bannerUrl?.startsWith("/uploads/")) {
    urls.add(config.hero.bannerUrl);
  }
  for (const sec of config.sections || []) {
    for (const sp of sec.speakers || []) {
      if (sp.imageUrl?.startsWith("/uploads/")) urls.add(sp.imageUrl);
    }
    for (const sp of sec.sponsors || []) {
      if (sp.logoUrl?.startsWith("/uploads/")) urls.add(sp.logoUrl);
    }
  }
  return urls;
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

    const ticketCategories = await TicketCategory.find({ eventId: event._id })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean();
    const availability = computeEventAvailability(event, ticketCategories);

    return res.json({ event, ticketCategories, availability });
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

    const oldDescription = existing.description;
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

    if (existing.landingConfig) {
      if (existing.landingConfig.hero) {
        existing.landingConfig.hero.heading = data.name;
        existing.landingConfig.hero.subheading = data.description;
      }
      for (const sec of existing.landingConfig.sections || []) {
        if (sec.type === "about" && (!sec.content || sec.content === oldDescription)) {
          sec.content = data.description;
        }
        if (sec.type === "venue") {
          sec.content = data.venue;
        }
        if (sec.type === "contact") {
          sec.contactEmail = data.contactEmail;
          sec.contactPhone = data.contactPhone;
        }
      }
      existing.markModified("landingConfig");
    }

    if (bannerFile) {
      const nextBannerUrl = `/uploads/${bannerFile.filename}`;
      existing.bannerUrl = nextBannerUrl;
      if (oldBannerUrl) bannerToDelete = oldBannerUrl;
      if (existing.landingConfig?.hero) {
        if (
          existing.landingConfig.hero.bannerUrl &&
          existing.landingConfig.hero.bannerUrl !== oldBannerUrl
        ) {
          bannerToDelete = existing.landingConfig.hero.bannerUrl;
        }
        existing.landingConfig.hero.bannerUrl = nextBannerUrl;
        existing.markModified("landingConfig");
      }
    } else if (removeBanner) {
      if (oldBannerUrl) bannerToDelete = oldBannerUrl;
      existing.bannerUrl = "";
      if (existing.landingConfig?.hero) {
        if (
          existing.landingConfig.hero.bannerUrl &&
          existing.landingConfig.hero.bannerUrl !== oldBannerUrl
        ) {
          bannerToDelete = existing.landingConfig.hero.bannerUrl;
        }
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

// Update landing page builder configuration (Module 4)
router.put("/:id/landing", async (req: AuthenticatedRequest, res) => {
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
        error: "Forbidden: you can only modify your own organization's events.",
      });
    }

    const parsed = landingConfigSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || "Invalid landing page configuration.",
      });
    }

    const previousUrls = collectLandingUploadUrls(existing.landingConfig);
    if (existing.bannerUrl?.startsWith("/uploads/")) {
      previousUrls.add(existing.bannerUrl);
    }

    const nextConfig: LandingConfig = parsed.data;
    const nextUrls = collectLandingUploadUrls(nextConfig);

    existing.landingConfig = nextConfig;
    existing.markModified("landingConfig");

    // Keep Event overview & Edit Details synchronized with Landing Page Builder edits
    existing.name = nextConfig.hero.heading.trim();
    existing.description = nextConfig.hero.subheading.trim();
    existing.bannerUrl = nextConfig.hero.bannerUrl || "";

    const venueSection = nextConfig.sections.find((s) => s.type === "venue");
    if (venueSection?.content && venueSection.content.trim().length >= 3) {
      existing.venue = venueSection.content.trim();
    }

    const contactSection = nextConfig.sections.find((s) => s.type === "contact");
    if (contactSection?.contactEmail && z.string().email().safeParse(contactSection.contactEmail.trim()).success) {
      existing.contactEmail = contactSection.contactEmail.trim().toLowerCase();
    }
    if (
      contactSection?.contactPhone &&
      /^[0-9+\-\s()]{7,20}$/.test(contactSection.contactPhone.trim())
    ) {
      existing.contactPhone = contactSection.contactPhone.trim();
    }

    await existing.save();

    // Clean up uploaded files that were removed or replaced
    const preserved = new Set<string>([
      existing.bannerUrl || "",
      existing.logoUrl || "",
      ...nextUrls,
    ]);
    await Promise.all(
      [...previousUrls]
        .filter((url) => !preserved.has(url))
        .map((url) => removeUploadedUrl(url))
    );

    return res.json({ event: existing });
  } catch (error) {
    console.error("Update landing page error:", error);
    return res.status(500).json({ error: "Failed to save landing page." });
  }
});

// Update dynamic registration form fields (Module 5)
router.put("/:id/form", async (req: AuthenticatedRequest, res) => {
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
        error: "Forbidden: you can only modify your own organization's events.",
      });
    }

    const parsed = formFieldsListSchema.safeParse(req.body?.formFields);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || "Invalid registration form configuration.",
      });
    }

    existing.formFields = parsed.data.map((f) => {
      const needsOptions =
        f.type === "dropdown" || f.type === "radio" || f.type === "checkbox";
      return {
        id: f.id,
        label: f.label,
        type: f.type,
        required: f.required,
        placeholder: f.placeholder || undefined,
        options: needsOptions ? f.options : undefined,
      };
    });
    existing.markModified("formFields");
    await existing.save();

    return res.json({ event: existing });
  } catch (error) {
    console.error("Update form fields error:", error);
    return res.status(500).json({ error: "Failed to save registration form." });
  }
});

// Configure ticket categories, event capacity, and registration window (Module 6)
router.put("/:id/tickets", async (req: AuthenticatedRequest, res) => {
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
        error: "Forbidden: you can only modify your own organization's events.",
      });
    }

    const parsed = ticketSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || "Invalid ticket settings.",
      });
    }

    const { maxCapacity, registrationStart, registrationEnd, categories } = parsed.data;

    const startDate = registrationStart
      ? new Date(`${registrationStart}T00:00:00.000Z`)
      : null;
    const endDate = registrationEnd
      ? new Date(`${registrationEnd}T23:59:59.999Z`)
      : null;

    if (startDate && endDate && endDate < startDate) {
      return res.status(400).json({
        error: "Registration end date must be on or after the start date.",
      });
    }

    if (maxCapacity !== null && maxCapacity < (existing.totalRegistered || 0)) {
      return res.status(400).json({
        error: `Maximum registration limit cannot be less than current registrations (${existing.totalRegistered}).`,
      });
    }

    const existingCategories = await TicketCategory.find({ eventId: existing._id });
    const existingById = new Map(
      existingCategories.map((cat) => [String(cat._id), cat])
    );

    const incomingIds = new Set<string>();
    for (const catInput of categories) {
      if (catInput.id) {
        if (!existingById.has(catInput.id)) {
          return res.status(400).json({
            error: `Ticket category "${catInput.name}" does not belong to this event.`,
          });
        }
        const current = existingById.get(catInput.id)!;
        if (catInput.quantity < (current.registeredCount || 0)) {
          return res.status(400).json({
            error: `"${catInput.name}" quantity cannot be less than existing registrations (${current.registeredCount}).`,
          });
        }
        incomingIds.add(catInput.id);
      }
    }

    for (const current of existingCategories) {
      if (!incomingIds.has(String(current._id)) && (current.registeredCount || 0) > 0) {
        return res.status(400).json({
          error: `Cannot delete "${current.name}" because ${current.registeredCount} participant(s) already registered for it.`,
        });
      }
    }

    // Apply updates, inserts, and safe deletions
    const toDeleteIds = existingCategories
      .filter((cat) => !incomingIds.has(String(cat._id)))
      .map((cat) => cat._id);

    if (toDeleteIds.length > 0) {
      await TicketCategory.deleteMany({ _id: { $in: toDeleteIds } });
    }

    for (let idx = 0; idx < categories.length; idx++) {
      const item = categories[idx];
      if (item.id && existingById.has(item.id)) {
        const doc = existingById.get(item.id)!;
        doc.name = item.name;
        doc.description = item.description || "";
        doc.quantity = item.quantity;
        doc.sortOrder = idx;
        await doc.save();
      } else {
        await TicketCategory.create({
          eventId: existing._id,
          name: item.name,
          description: item.description || "",
          quantity: item.quantity,
          registeredCount: 0,
          sortOrder: idx,
        });
      }
    }

    existing.maxCapacity = maxCapacity ?? null;
    existing.registrationStart = startDate;
    existing.registrationEnd = endDate;
    await existing.save();

    const updatedCategories = await TicketCategory.find({ eventId: existing._id })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean();
    const availability = computeEventAvailability(existing, updatedCategories);

    return res.json({
      event: existing,
      ticketCategories: updatedCategories,
      availability,
    });
  } catch (error) {
    console.error("Update ticket settings error:", error);
    return res.status(500).json({ error: "Failed to save ticket categories." });
  }
});

// Publish, unpublish, or close registrations for an event (Module 7)
router.patch("/:id/status", async (req: AuthenticatedRequest, res) => {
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
        error: "Forbidden: you can only modify your own organization's events.",
      });
    }

    if (existing.isTakenDown) {
      return res.status(403).json({
        error: "This event has been taken down by platform administration and cannot be modified.",
      });
    }

    const parsed = statusUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Status must be DRAFT, PUBLISHED, CLOSED, or CANCELLED.",
      });
    }

    const nextStatus = parsed.data.status;
    if (nextStatus === "PUBLISHED") {
      const catCount = await TicketCategory.countDocuments({ eventId: existing._id });
      if (catCount === 0) {
        return res.status(400).json({
          error: "Please add at least one ticket category before publishing this event.",
        });
      }
    }

    existing.status = nextStatus;
    await existing.save();

    const ticketCategories = await TicketCategory.find({ eventId: existing._id })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean();
    const availability = computeEventAvailability(existing, ticketCategories);

    return res.json({ event: existing, ticketCategories, availability });
  } catch (error) {
    console.error("Update event status error:", error);
    return res.status(500).json({ error: "Failed to update event status." });
  }
});

// Event management: list participants with search & filters (Module 9)
router.get("/:id/registrations", async (req: AuthenticatedRequest, res) => {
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
        error: "Forbidden: you can only access your own organization's registrations.",
      });
    }

    const { filter, error: filterError } = buildRegistrationFilter(
      event._id,
      req.query as Record<string, unknown>
    );
    if (filterError) {
      return res.status(400).json({ error: filterError });
    }

    const [ticketCategories, docs] = await Promise.all([
      TicketCategory.find({ eventId: event._id })
        .sort({ sortOrder: 1, createdAt: 1 })
        .lean(),
      Registration.find(filter)
        .sort({ createdAt: -1 })
        .populate("ticketCategoryId", "name")
        .lean(),
    ]);

    const availability = computeEventAvailability(event, ticketCategories);

    const registrations = docs.map((doc) => {
      const cat = doc.ticketCategoryId as unknown as {
        _id?: unknown;
        name?: string;
      } | null;
      return {
        id: String(doc._id),
        registrationCode: doc.registrationCode,
        participantName: doc.participantName,
        participantEmail: doc.participantEmail,
        participantPhone: doc.participantPhone,
        ticketCategoryId: cat?._id
          ? String(cat._id)
          : String(doc.ticketCategoryId),
        ticketCategoryName: cat?.name || "General",
        responses: doc.responses || {},
        createdAt: doc.createdAt,
      };
    });

    return res.json({
      event,
      availability,
      registrations,
    });
  } catch (error) {
    console.error("List event registrations error:", error);
    return res.status(500).json({ error: "Failed to load registrations." });
  }
});

// Export filtered participants as CSV (Module 9)
router.get("/:id/registrations/export", async (req: AuthenticatedRequest, res) => {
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
        error: "Forbidden: you can only export your own organization's registrations.",
      });
    }

    const { filter, error: filterError } = buildRegistrationFilter(
      event._id,
      req.query as Record<string, unknown>
    );
    if (filterError) {
      return res.status(400).json({ error: filterError });
    }

    const docs = await Registration.find(filter)
      .sort({ createdAt: -1 })
      .populate("ticketCategoryId", "name")
      .lean();

    const dynamicKeys: string[] = [];
    const seenKeys = new Set<string>();
    for (const field of event.formFields || []) {
      const label = field.label.trim();
      if (label && !seenKeys.has(label)) {
        seenKeys.add(label);
        dynamicKeys.push(label);
      }
    }
    for (const doc of docs) {
      for (const key of Object.keys(doc.responses || {})) {
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          dynamicKeys.push(key);
        }
      }
    }

    const headers = [
      "Registration ID",
      "Name",
      "Email",
      "Phone",
      "Ticket Category",
      "Registered At",
      ...dynamicKeys,
    ];

    const rows = docs.map((doc) => {
      const cat = doc.ticketCategoryId as unknown as { name?: string } | null;
      const resp = (doc.responses || {}) as Record<string, unknown>;
      return [
        doc.registrationCode,
        doc.participantName,
        doc.participantEmail,
        doc.participantPhone,
        cat?.name || "General",
        new Date(doc.createdAt).toISOString(),
        ...dynamicKeys.map((k) => resp[k] ?? ""),
      ]
        .map(escapeCsvCell)
        .join(",");
    });

    const csvContent = [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${event.slug}-participants.csv"`
    );
    return res.send(csvContent);
  } catch (error) {
    console.error("Export participants CSV error:", error);
    return res.status(500).json({ error: "Failed to export CSV." });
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

    const urlsToRemove = collectLandingUploadUrls(existing.landingConfig);
    if (existing.bannerUrl) urlsToRemove.add(existing.bannerUrl);
    if (existing.logoUrl) urlsToRemove.add(existing.logoUrl);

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
