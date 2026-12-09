import { Router } from "express";
import mongoose from "mongoose";
import { AuthenticatedRequest, requireOrgAuth } from "../middleware/auth";
import { Event } from "../models/Event";

const router = Router();

router.use(requireOrgAuth);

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

export default router;
