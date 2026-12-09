import { Router } from "express";
import { Types } from "mongoose";
import { AuthenticatedRequest, requireOrgAuth } from "../middleware/auth";
import { Event } from "../models/Event";
import { Registration } from "../models/Registration";
// Ensure TicketCategory model is registered before populate()
import "../models/TicketCategory";

const router = Router();

router.use(requireOrgAuth);

interface LeanEventSummary {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  category: string;
  date: Date;
  startTime: string;
  endTime: string;
  mode: string;
  venue: string;
  status: string;
  maxCapacity?: number | null;
  totalRegistered?: number;
  bannerUrl?: string;
}

function serializeDashboardEvent(e: LeanEventSummary) {
  return {
    id: String(e._id),
    name: e.name,
    slug: e.slug,
    category: e.category,
    date: e.date,
    startTime: e.startTime,
    endTime: e.endTime,
    mode: e.mode,
    venue: e.venue,
    status: e.status,
    maxCapacity: e.maxCapacity ?? null,
    totalRegistered: e.totalRegistered ?? 0,
    bannerUrl: e.bannerUrl || "",
  };
}

router.get("/", async (req: AuthenticatedRequest, res) => {
  try {
    const organizationId = req.organizationId!;

    const events = (await Event.find({ organizationId })
      .sort({ date: 1 })
      .select(
        "name slug category date startTime endTime mode venue status maxCapacity totalRegistered bannerUrl createdAt"
      )
      .lean()) as unknown as LeanEventSummary[];

    const eventIds = events.map((e) => e._id);
    const now = new Date();
    // Compare against UTC midnight so date-only values stored at 00:00Z classify consistently
    const startOfTodayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );

    const upcomingEvents = events
      .filter((e) => new Date(e.date) >= startOfTodayUtc)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const pastEvents = events
      .filter((e) => new Date(e.date) < startOfTodayUtc)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const totalEvents = events.length;
    const totalActiveEvents = upcomingEvents.filter(
      (e) => e.status === "PUBLISHED"
    ).length;

    let totalRegistrations = 0;
    let recentRegistrations: Array<{
      id: string;
      registrationCode: string;
      participantName: string;
      participantEmail: string;
      participantPhone: string;
      eventId: string;
      eventName: string;
      ticketCategoryName: string;
      createdAt: Date;
    }> = [];

    if (eventIds.length > 0) {
      const [regCount, recentDocs] = await Promise.all([
        Registration.countDocuments({ eventId: { $in: eventIds } }),
        Registration.find({ eventId: { $in: eventIds } })
          .sort({ createdAt: -1 })
          .limit(10)
          .populate("eventId", "name slug")
          .populate("ticketCategoryId", "name")
          .lean(),
      ]);

      totalRegistrations = regCount;
      recentRegistrations = recentDocs.map((doc) => {
        const ev = doc.eventId as unknown as { _id?: unknown; name?: string } | null;
        const cat = doc.ticketCategoryId as unknown as { name?: string } | null;
        return {
          id: String(doc._id),
          registrationCode: doc.registrationCode,
          participantName: doc.participantName,
          participantEmail: doc.participantEmail,
          participantPhone: doc.participantPhone,
          eventId: ev?._id ? String(ev._id) : String(doc.eventId),
          eventName: ev?.name || "Event",
          ticketCategoryName: cat?.name || "General",
          createdAt: doc.createdAt,
        };
      });
    }

    return res.json({
      stats: {
        totalEvents,
        totalActiveEvents,
        totalRegistrations,
      },
      upcomingEvents: upcomingEvents.map(serializeDashboardEvent),
      pastEvents: pastEvents.map(serializeDashboardEvent),
      recentRegistrations,
    });
  } catch (error) {
    console.error("Dashboard load error:", error);
    return res.status(500).json({ error: "Failed to load organization dashboard." });
  }
});

export default router;
