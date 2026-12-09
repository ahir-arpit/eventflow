export type EventMode = "OFFLINE" | "ONLINE";
export type EventStatus = "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";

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
  content?: string;
  items?: ScheduleItem[];
  speakers?: SpeakerItem[];
  sponsors?: SponsorItem[];
  faqs?: FaqItem[];
  contactEmail?: string;
  contactPhone?: string;
  contactNote?: string;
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
  options?: string[];
}

export interface EventDetail {
  _id: string;
  organizationId: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: EventMode;
  venue: string;
  organizerName: string;
  organizerDetails: string;
  contactEmail: string;
  contactPhone: string;
  bannerUrl?: string;
  logoUrl?: string;
  status: EventStatus;
  maxCapacity?: number | null;
  totalRegistered: number;
  registrationStart?: string | null;
  registrationEnd?: string | null;
  landingConfig?: LandingConfig;
  formFields?: DynamicFormField[];
  createdAt: string;
  updatedAt: string;
}

export interface TicketCategoryItem {
  _id: string;
  eventId: string;
  name: string;
  description?: string;
  quantity: number;
  registeredCount: number;
  sortOrder: number;
}

export type AvailabilityReason =
  | "OPEN"
  | "NOT_PUBLISHED"
  | "CLOSED"
  | "CANCELLED"
  | "NOT_STARTED"
  | "ENDED"
  | "NO_TICKETS"
  | "SOLD_OUT";

export interface CategoryAvailability {
  id: string;
  name: string;
  description: string;
  quantity: number;
  registeredCount: number;
  remainingSeats: number;
  isAvailable: boolean;
}

export interface EventAvailability {
  isOpen: boolean;
  reason: AvailabilityReason;
  message: string;
  totalRemainingSeats: number;
  categories: CategoryAvailability[];
}

export interface EventDetailResponse {
  event: EventDetail;
  ticketCategories?: TicketCategoryItem[];
  availability?: EventAvailability;
}

export interface EventRegistrationItem {
  id: string;
  registrationCode: string;
  participantName: string;
  participantEmail: string;
  participantPhone: string;
  ticketCategoryId: string;
  ticketCategoryName: string;
  responses: Record<string, string | string[] | number>;
  createdAt: string;
}

export interface EventRegistrationsResponse {
  event: EventDetail;
  availability: EventAvailability;
  registrations: EventRegistrationItem[];
}
