import { DynamicFormField, LandingConfig, SectionType } from "@/types/event";

export const SECTION_LABELS: Record<SectionType, string> = {
  about: "About the Event",
  schedule: "Event Schedule",
  speakers: "Speakers / Guests",
  sponsors: "Sponsors",
  venue: "Venue Details",
  faqs: "FAQs",
  contact: "Contact Information",
};

export function createDefaultLandingConfig(params: {
  name: string;
  description: string;
  bannerUrl?: string | null;
  venue: string;
  mode: string;
  contactEmail: string;
  contactPhone: string;
}): LandingConfig {
  return {
    templateId: "classic",
    hero: {
      heading: params.name,
      subheading: params.description,
      bannerUrl: params.bannerUrl || undefined,
      highlights: ["Free Registration", params.mode === "ONLINE" ? "Online Event" : "In-Person Event"],
    },
    theme: {
      primaryColor: "#4f46e5",
      backgroundColor: "#f8fafc",
      surfaceColor: "#ffffff",
      textColor: "#0f172a",
      fontFamily: "sans",
    },
    sections: [
      {
        id: "sec-about",
        type: "about",
        title: "About the Event",
        enabled: true,
        content: params.description,
      },
      {
        id: "sec-schedule",
        type: "schedule",
        title: "Event Schedule",
        enabled: true,
        items: [{ time: "10:00 AM", title: "Opening & Welcome", description: "Check-in and introduction." }],
      },
      {
        id: "sec-speakers",
        type: "speakers",
        title: "Speakers / Guests",
        enabled: false,
        speakers: [],
      },
      {
        id: "sec-sponsors",
        type: "sponsors",
        title: "Sponsors",
        enabled: false,
        sponsors: [],
      },
      {
        id: "sec-venue",
        type: "venue",
        title: "Venue Details",
        enabled: true,
        content: params.venue,
      },
      {
        id: "sec-faqs",
        type: "faqs",
        title: "FAQs",
        enabled: false,
        faqs: [],
      },
      {
        id: "sec-contact",
        type: "contact",
        title: "Contact Information",
        enabled: true,
        contactEmail: params.contactEmail,
        contactPhone: params.contactPhone,
        contactNote: "Reach out to the organizing team for any questions.",
      },
    ],
  };
}

export function createDefaultFormFields(): DynamicFormField[] {
  return [
    {
      id: "field_full_name",
      label: "Full Name",
      type: "short_text",
      required: true,
      placeholder: "Enter your full name",
    },
    {
      id: "field_email",
      label: "Email Address",
      type: "email",
      required: true,
      placeholder: "you@example.com",
    },
    {
      id: "field_phone",
      label: "Phone Number",
      type: "phone",
      required: true,
      placeholder: "+91 9876543210",
    },
  ];
}
