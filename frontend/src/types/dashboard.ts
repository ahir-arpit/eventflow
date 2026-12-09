export interface DashboardStats {
  totalEvents: number;
  totalActiveEvents: number;
  totalRegistrations: number;
}

export interface DashboardEventItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: "OFFLINE" | "ONLINE";
  venue: string;
  status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  maxCapacity: number | null;
  totalRegistered: number;
  bannerUrl: string;
}

export interface RecentRegistrationItem {
  id: string;
  registrationCode: string;
  participantName: string;
  participantEmail: string;
  participantPhone: string;
  eventId: string;
  eventName: string;
  ticketCategoryName: string;
  createdAt: string;
}

export interface DashboardResponse {
  stats: DashboardStats;
  upcomingEvents: DashboardEventItem[];
  pastEvents: DashboardEventItem[];
  recentRegistrations: RecentRegistrationItem[];
}
