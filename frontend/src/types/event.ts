export type EventMode = "OFFLINE" | "ONLINE";
export type EventStatus = "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";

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
  createdAt: string;
  updatedAt: string;
}
