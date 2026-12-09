export type SectionType =
  | "about"
  | "schedule"
  | "speakers"
  | "sponsors"
  | "venue"
  | "faqs"
  | "contact";

export interface ScheduleItem {
  time: string;
  title: string;
  description?: string;
}

export interface SpeakerItem {
  name: string;
  role: string;
  bio?: string;
  imageUrl?: string;
}

export interface SponsorItem {
  name: string;
  tier?: string;
  logoUrl?: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface LandingSection {
  id: string;
  type: SectionType;
  title: string;
  enabled: boolean;
  // Section-specific structured payload
  content?: string; // Used by about, venue
  items?: ScheduleItem[]; // Used by schedule
  speakers?: SpeakerItem[]; // Used by speakers
  sponsors?: SponsorItem[]; // Used by sponsors
  faqs?: FaqItem[]; // Used by faqs
  contactEmail?: string; // Used by contact
  contactPhone?: string; // Used by contact
  contactNote?: string; // Used by contact
}

export interface LandingTheme {
  primaryColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  fontFamily: "sans" | "serif" | "mono";
}

export interface LandingConfig {
  templateId: "classic";
  hero: {
    heading: string;
    subheading: string;
    bannerUrl?: string;
    highlights: string[];
  };
  theme: LandingTheme;
  sections: LandingSection[];
}

export type DynamicFieldType =
  | "short_text"
  | "long_text"
  | "email"
  | "phone"
  | "number"
  | "dropdown"
  | "radio"
  | "checkbox"
  | "date";

export interface DynamicFormField {
  id: string;
  label: string;
  type: DynamicFieldType;
  required: boolean;
  placeholder?: string;
  options?: string[]; // Used by dropdown, radio, checkbox
}

export interface TicketCategoryInput {
  id?: string;
  name: string;
  description?: string;
  quantity: number;
}
