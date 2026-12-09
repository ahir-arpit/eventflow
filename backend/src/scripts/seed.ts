import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../config/db";
import { createDefaultFormFields, createDefaultLandingConfig } from "../lib/defaults";
import { Event } from "../models/Event";
import { Organization } from "../models/Organization";
import { TicketCategory } from "../models/TicketCategory";

const DEMO_ORG_EMAIL = "demo@eventflow.local";
const DEMO_ORG_PASSWORD = "Demo@123456";
const DEMO_EVENT_SLUG = "techfest-2027";

async function seed(): Promise<void> {
  await connectDB();

  let org = await Organization.findOne({ email: DEMO_ORG_EMAIL });
  if (!org) {
    const passwordHash = await bcrypt.hash(DEMO_ORG_PASSWORD, 10);
    org = await Organization.create({
      name: "EventFlow Demo Organization",
      email: DEMO_ORG_EMAIL,
      phone: "+91 9876543210",
      passwordHash,
      description:
        "Sample organization workspace showcasing EventFlow event landing pages, custom registration forms, and ticket capacity management.",
      isActive: true,
    });
    console.log(`[seed] Created organization: ${DEMO_ORG_EMAIL}`);
  } else {
    console.log(`[seed] Organization already exists: ${DEMO_ORG_EMAIL}`);
  }

  let event = await Event.findOne({ slug: DEMO_EVENT_SLUG });
  if (!event) {
    const description =
      "A full-day developer conference covering cloud architecture, modern web engineering, and AI tooling with live demos and networking.";
    const venue = "Main Auditorium, Bengaluru";

    event = await Event.create({
      organizationId: org._id,
      slug: DEMO_EVENT_SLUG,
      name: "TechFest 2027",
      description,
      category: "Conference",
      date: new Date("2027-02-15T00:00:00.000Z"),
      startTime: "10:00",
      endTime: "17:00",
      mode: "OFFLINE",
      venue,
      organizerName: org.name,
      organizerDetails: org.description || "Hosted by EventFlow Demo Organization.",
      contactEmail: DEMO_ORG_EMAIL,
      contactPhone: "+91 9876543210",
      status: "PUBLISHED",
      isTakenDown: false,
      maxCapacity: 250,
      totalRegistered: 0,
      registrationStart: null,
      registrationEnd: new Date("2027-02-14T00:00:00.000Z"),
      landingConfig: createDefaultLandingConfig({
        name: "TechFest 2027",
        description,
        venue,
        mode: "OFFLINE",
        contactEmail: DEMO_ORG_EMAIL,
        contactPhone: "+91 9876543210",
      }),
      formFields: createDefaultFormFields(),
    });

    await TicketCategory.insertMany([
      {
        eventId: event._id,
        name: "General",
        description: "Standard free conference entry pass",
        quantity: 150,
        registeredCount: 0,
        sortOrder: 0,
      },
      {
        eventId: event._id,
        name: "Student Pass",
        description: "Valid for students with a college ID",
        quantity: 70,
        registeredCount: 0,
        sortOrder: 1,
      },
      {
        eventId: event._id,
        name: "VIP",
        description: "Priority seating and speaker lounge access",
        quantity: 30,
        registeredCount: 0,
        sortOrder: 2,
      },
    ]);

    console.log(`[seed] Created published event: /event/${DEMO_EVENT_SLUG}`);
  } else {
    console.log(`[seed] Event already exists: /event/${DEMO_EVENT_SLUG}`);
  }

  console.log("[seed] Done.");
  console.log(`  Demo Organization Login: ${DEMO_ORG_EMAIL} / ${DEMO_ORG_PASSWORD}`);
}

seed()
  .catch((err) => {
    console.error("[seed] Failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
