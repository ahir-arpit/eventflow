import crypto from "crypto";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Event } from "../models/Event";
import { Organization } from "../models/Organization";
import { Registration } from "../models/Registration";
import { TicketCategory } from "../models/TicketCategory";
import { computeEventAvailability } from "../lib/availability";
import { validateFormSubmission } from "../lib/formValidation";
import { sendRegistrationConfirmationEmail } from "../lib/mailer";
import type { DynamicFormField } from "../types/event";

const router = Router();

const registerPayloadSchema = z.object({
  ticketCategoryId: z
    .string()
    .trim()
    .refine((val) => mongoose.isValidObjectId(val), "Please select a valid ticket category."),
  responses: z.record(z.unknown()),
});

function generateRegistrationCode(): string {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `REG-${year}-${suffix}`;
}

function extractParticipantMeta(
  fields: DynamicFormField[],
  sanitized: Record<string, string | string[] | number>
) {
  let name = "";
  let email = "";
  let phone = "";

  for (const field of fields) {
    const raw = sanitized[field.id];
    const str = Array.isArray(raw)
      ? raw.join(", ")
      : raw !== undefined
        ? String(raw).trim()
        : "";
    if (!str) continue;

    if (!email && (field.type === "email" || /email/i.test(field.label))) {
      email = str.toLowerCase();
    }
    if (!phone && (field.type === "phone" || /phone|mobile|whatsapp/i.test(field.label))) {
      phone = str;
    }
    if (!name && (field.type === "short_text" || /name/i.test(field.label))) {
      if (/name/i.test(field.label)) {
        name = str;
      }
    }
  }

  if (!name) {
    for (const field of fields) {
      if (field.type === "short_text" && sanitized[field.id]) {
        name = String(sanitized[field.id]).trim();
        break;
      }
    }
  }

  return {
    participantName: name || email || "Participant",
    participantEmail: email,
    participantPhone: phone,
  };
}

function buildLabeledResponses(
  fields: DynamicFormField[],
  sanitized: Record<string, string | string[] | number>
): Record<string, string | string[] | number> {
  const labeled: Record<string, string | string[] | number> = {};
  const usedKeys = new Set<string>();

  for (const field of fields) {
    let key = field.label.trim() || field.id;
    if (usedKeys.has(key)) {
      let n = 2;
      while (usedKeys.has(`${key} (${n})`)) n++;
      key = `${key} (${n})`;
    }
    usedKeys.add(key);
    labeled[key] = sanitized[field.id] ?? "";
  }

  return labeled;
}

// List all currently published (live) events across active organizations
router.get("/", async (_req, res) => {
  try {
    const activeOrgs = await Organization.find({ isActive: true })
      .select("_id")
      .lean();
    const activeOrgIds = activeOrgs.map((org) => org._id);

    if (activeOrgIds.length === 0) {
      return res.json({ events: [] });
    }

    const liveEvents = await Event.find({
      status: "PUBLISHED",
      isTakenDown: { $ne: true },
      organizationId: { $in: activeOrgIds },
    })
      .sort({ date: 1, createdAt: -1 })
      .lean();

    if (liveEvents.length === 0) {
      return res.json({ events: [] });
    }

    const eventIds = liveEvents.map((ev) => ev._id);
    const categories = await TicketCategory.find({ eventId: { $in: eventIds } })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean();

    const catsByEvent = new Map<string, typeof categories>();
    for (const cat of categories) {
      const key = String(cat.eventId);
      const list = catsByEvent.get(key) || [];
      list.push(cat);
      catsByEvent.set(key, list);
    }

    const payload = liveEvents.map((ev) => {
      const eventCats = catsByEvent.get(String(ev._id)) || [];
      const availability = computeEventAvailability(ev, eventCats);
      return {
        _id: String(ev._id),
        slug: ev.slug,
        name: ev.name,
        description: ev.description,
        category: ev.category,
        date: ev.date,
        startTime: ev.startTime,
        endTime: ev.endTime,
        mode: ev.mode,
        venue: ev.venue,
        organizerName: ev.organizerName,
        bannerUrl: ev.bannerUrl || ev.landingConfig?.hero?.bannerUrl || "",
        logoUrl: ev.logoUrl || "",
        isOpen: availability.isOpen,
        availabilityReason: availability.reason,
        totalRemainingSeats: availability.totalRemainingSeats,
        totalRegistered: ev.totalRegistered || 0,
        maxCapacity: ev.maxCapacity ?? null,
      };
    });

    return res.json({ events: payload });
  } catch (error) {
    console.error("List public live events error:", error);
    return res.status(500).json({ error: "Failed to load live events." });
  }
});

// Public event landing page data (no authentication required)
router.get("/:slug", async (req, res) => {
  try {
    const slug = String(req.params.slug).trim().toLowerCase();
    if (!slug) {
      return res.status(404).json({ error: "Event not found." });
    }

    const event = await Event.findOne({ slug }).lean();
    if (!event || event.status === "DRAFT" || event.isTakenDown) {
      return res.status(404).json({ error: "Event not found or not published." });
    }

    const orgActive = await Organization.exists({
      _id: event.organizationId,
      isActive: true,
    });
    if (!orgActive) {
      return res.status(404).json({ error: "Event not found or unavailable." });
    }

    const ticketCategories = await TicketCategory.find({ eventId: event._id })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean();

    const availability = computeEventAvailability(event, ticketCategories);

    return res.json({
      event: {
        _id: String(event._id),
        slug: event.slug,
        name: event.name,
        description: event.description,
        category: event.category,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        mode: event.mode,
        venue: event.venue,
        organizerName: event.organizerName,
        organizerDetails: event.organizerDetails,
        contactEmail: event.contactEmail,
        contactPhone: event.contactPhone,
        bannerUrl: event.bannerUrl || "",
        logoUrl: event.logoUrl || "",
        status: event.status,
        registrationStart: event.registrationStart || null,
        registrationEnd: event.registrationEnd || null,
        landingConfig: event.landingConfig,
        formFields: event.formFields,
      },
      availability,
    });
  } catch (error) {
    console.error("Fetch public event error:", error);
    return res.status(500).json({ error: "Failed to load event page." });
  }
});

// Public participant registration submission (Module 8)
router.post("/:slug/register", async (req, res) => {
  try {
    const slug = String(req.params.slug).trim().toLowerCase();
    const event = await Event.findOne({ slug });
    if (!event || event.status === "DRAFT" || event.isTakenDown) {
      return res.status(404).json({ error: "Event not found or not published." });
    }

    const orgActive = await Organization.exists({
      _id: event.organizationId,
      isActive: true,
    });
    if (!orgActive) {
      return res.status(404).json({ error: "Event not found or unavailable." });
    }

    const ticketCategories = await TicketCategory.find({ eventId: event._id })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean();
    const availability = computeEventAvailability(event, ticketCategories);

    if (!availability.isOpen) {
      return res.status(400).json({ error: availability.message });
    }

    const parsed = registerPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || "Invalid registration payload.",
      });
    }

    const { ticketCategoryId, responses } = parsed.data;
    const fields = event.formFields || [];
    const formCheck = validateFormSubmission(fields, responses);
    if (!formCheck.valid) {
      return res.status(400).json({
        error: formCheck.firstError || "Please check all required registration fields.",
        fieldErrors: formCheck.errors,
      });
    }

    // Atomically reserve a seat in the chosen ticket category
    const reservedCategory = await TicketCategory.findOneAndUpdate(
      {
        _id: ticketCategoryId,
        eventId: event._id,
        $expr: { $lt: ["$registeredCount", "$quantity"] },
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!reservedCategory) {
      const catExists = await TicketCategory.exists({
        _id: ticketCategoryId,
        eventId: event._id,
      });
      return res.status(catExists ? 409 : 400).json({
        error: catExists
          ? "Selected ticket category is sold out."
          : "Selected ticket category does not belong to this event.",
      });
    }

    // Atomically reserve an event-level seat if maxCapacity is set
    const eventFilter: Record<string, unknown> = {
      _id: event._id,
      status: "PUBLISHED",
    };
    if (event.maxCapacity != null) {
      eventFilter.$expr = { $lt: ["$totalRegistered", "$maxCapacity"] };
    }

    const updatedEvent = await Event.findOneAndUpdate(
      eventFilter,
      { $inc: { totalRegistered: 1 } },
      { new: true }
    );

    if (!updatedEvent) {
      await TicketCategory.updateOne(
        { _id: reservedCategory._id },
        { $inc: { registeredCount: -1 } }
      );
      return res.status(409).json({
        error: "All seats for this event are filled.",
      });
    }

    const meta = extractParticipantMeta(fields, formCheck.sanitized);
    const labeledResponses = buildLabeledResponses(fields, formCheck.sanitized);

    let createdRegistration = null;
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const code = generateRegistrationCode();
        try {
          createdRegistration = await Registration.create({
            registrationCode: code,
            eventId: event._id,
            ticketCategoryId: reservedCategory._id,
            participantName: meta.participantName,
            participantEmail: meta.participantEmail,
            participantPhone: meta.participantPhone,
            responses: labeledResponses,
          });
          break;
        } catch (err) {
          const isDup =
            typeof err === "object" &&
            err !== null &&
            (err as { code?: number }).code === 11000;
          if (isDup && attempt < 2) continue;
          throw err;
        }
      }
    } catch (err) {
      await Promise.all([
        TicketCategory.updateOne(
          { _id: reservedCategory._id },
          { $inc: { registeredCount: -1 } }
        ),
        Event.updateOne(
          { _id: event._id },
          { $inc: { totalRegistered: -1 } }
        ),
      ]);
      throw err;
    }

    if (!createdRegistration) {
      throw new Error("Failed to create registration record.");
    }

    // Bound email wait so confirmation responds quickly even if SMTP is slow or blocked
    const emailTimeoutFallback = new Promise<{
      sent: boolean;
      error?: string;
    }>((resolve) => {
      setTimeout(
        () =>
          resolve({
            sent: false,
            error: "Email delivery took too long; your ticket is still confirmed.",
          }),
        5500
      );
    });

    const emailResult = await Promise.race([
      sendRegistrationConfirmationEmail({
        to: meta.participantEmail,
        participantName: meta.participantName,
        registrationCode: createdRegistration.registrationCode,
        eventSlug: event.slug,
        eventName: event.name,
        eventDate: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        venue: event.venue,
        mode: event.mode,
        ticketCategoryName: reservedCategory.name,
        organizerName: event.organizerName,
        contactEmail: event.contactEmail,
      }),
      emailTimeoutFallback,
    ]);

    return res.status(201).json({
      registration: {
        id: String(createdRegistration._id),
        registrationCode: createdRegistration.registrationCode,
        participantName: createdRegistration.participantName,
        participantEmail: createdRegistration.participantEmail,
        participantPhone: createdRegistration.participantPhone,
        ticketCategoryName: reservedCategory.name,
        responses: createdRegistration.responses,
        createdAt: createdRegistration.createdAt,
      },
      event: {
        slug: event.slug,
        name: event.name,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        mode: event.mode,
        venue: event.venue,
        organizerName: event.organizerName,
        contactEmail: event.contactEmail,
      },
      emailStatus: emailResult,
    });
  } catch (error) {
    console.error("Participant registration error:", error);
    return res.status(500).json({ error: "Failed to complete registration." });
  }
});

// Public confirmation lookup (supports page refresh after registration)
router.get("/:slug/registrations/:code", async (req, res) => {
  try {
    const slug = String(req.params.slug).trim().toLowerCase();
    const code = String(req.params.code).trim().toUpperCase();

    const event = await Event.findOne({ slug }).lean();
    if (!event || event.status === "DRAFT") {
      return res.status(404).json({ error: "Event not found." });
    }

    const reg = await Registration.findOne({
      eventId: event._id,
      registrationCode: code,
    })
      .populate("ticketCategoryId", "name")
      .lean();

    if (!reg) {
      return res.status(404).json({ error: "Registration record not found." });
    }

    const cat = reg.ticketCategoryId as unknown as { name?: string } | null;

    return res.json({
      registration: {
        id: String(reg._id),
        registrationCode: reg.registrationCode,
        participantName: reg.participantName,
        participantEmail: reg.participantEmail,
        participantPhone: reg.participantPhone,
        ticketCategoryName: cat?.name || "General",
        responses: reg.responses,
        createdAt: reg.createdAt,
      },
      event: {
        slug: event.slug,
        name: event.name,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        mode: event.mode,
        venue: event.venue,
        organizerName: event.organizerName,
        contactEmail: event.contactEmail,
      },
    });
  } catch (error) {
    console.error("Fetch registration confirmation error:", error);
    return res.status(500).json({ error: "Failed to load registration confirmation." });
  }
});

export default router;
