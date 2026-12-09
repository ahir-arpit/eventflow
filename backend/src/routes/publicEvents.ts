import { Router } from "express";
import { Event } from "../models/Event";
import { TicketCategory } from "../models/TicketCategory";
import { computeEventAvailability } from "../lib/availability";

const router = Router();

// Public event landing page data (no authentication required)
router.get("/:slug", async (req, res) => {
  try {
    const slug = String(req.params.slug).trim().toLowerCase();
    if (!slug) {
      return res.status(404).json({ error: "Event not found." });
    }

    const event = await Event.findOne({ slug }).lean();
    if (!event || event.status === "DRAFT") {
      return res.status(404).json({ error: "Event not found or not published." });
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

export default router;
