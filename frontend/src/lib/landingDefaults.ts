import type { EventDetail, LandingConfig, LandingSection, SectionType } from "@/types/event";

export const SECTION_LABELS: Record<SectionType, string> = {
  about: "About the Event",
  schedule: "Event Schedule",
  speakers: "Speakers / Guests",
  sponsors: "Sponsors",
  venue: "Venue Details",
  faqs: "FAQs",
  contact: "Contact Information",
};

export const ALL_SECTION_TYPES: SectionType[] = [
  "about",
  "schedule",
  "speakers",
  "sponsors",
  "venue",
  "faqs",
  "contact",
];

export function createSectionByType(
  type: SectionType,
  event?: Pick<EventDetail, "description" | "venue" | "contactEmail" | "contactPhone">
): LandingSection {
  const id = `sec-${type}-${Date.now().toString(36)}`;
  switch (type) {
    case "about":
      return {
        id,
        type,
        title: "About the Event",
        enabled: true,
        content: event?.description || "",
      };
    case "schedule":
      return {
        id,
        type,
        title: "Event Schedule",
        enabled: true,
        items: [{ time: "10:00 AM", title: "Session Title", description: "" }],
      };
    case "speakers":
      return {
        id,
        type,
        title: "Speakers / Guests",
        enabled: true,
        speakers: [{ name: "", role: "", bio: "", imageUrl: "" }],
      };
    case "sponsors":
      return {
        id,
        type,
        title: "Sponsors",
        enabled: true,
        sponsors: [{ name: "", tier: "Partner", logoUrl: "" }],
      };
    case "venue":
      return {
        id,
        type,
        title: "Venue Details",
        enabled: true,
        content: event?.venue || "",
      };
    case "faqs":
      return {
        id,
        type,
        title: "FAQs",
        enabled: true,
        faqs: [{ question: "", answer: "" }],
      };
    case "contact":
      return {
        id,
        type,
        title: "Contact Information",
        enabled: true,
        contactEmail: event?.contactEmail || "",
        contactPhone: event?.contactPhone || "",
        contactNote: "Reach out to the organizing team for any questions.",
      };
  }
}

export function createFallbackLandingConfig(event: EventDetail): LandingConfig {
  return {
    templateId: "classic",
    hero: {
      heading: event.name,
      subheading: event.description,
      bannerUrl: event.bannerUrl || undefined,
      highlights: [
        "Free Registration",
        event.mode === "ONLINE" ? "Online Event" : "In-Person Event",
      ],
    },
    theme: {
      primaryColor: "#4f46e5",
      backgroundColor: "#f8fafc",
      surfaceColor: "#ffffff",
      textColor: "#0f172a",
      fontFamily: "sans",
    },
    sections: [
      createSectionByType("about", event),
      createSectionByType("schedule", event),
      createSectionByType("venue", event),
      createSectionByType("contact", event),
    ],
  };
}
