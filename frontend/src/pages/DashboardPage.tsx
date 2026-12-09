import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Calendar,
  CalendarCheck,
  Clock,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Ticket,
  Users,
  Video,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { apiRequest, resolveAssetUrl } from "@/lib/api";
import type { DashboardEventItem, DashboardResponse } from "@/types/dashboard";

const STATUS_BADGE: Record<DashboardEventItem["status"], string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  PUBLISHED: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
  CLOSED: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
  CANCELLED: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function EventCard({ event }: { event: DashboardEventItem }) {
  return (
    <Link
      to={`/events/${event.id}`}
      className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-indigo-200 hover:shadow-sm sm:flex-row sm:items-center"
    >
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-base font-semibold text-slate-900">
            {event.name}
          </h3>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[event.status]}`}
          >
            {event.status}
          </span>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
            {event.category}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(event.date)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {event.startTime} – {event.endTime}
          </span>
          <span className="inline-flex items-center gap-1">
            {event.mode === "ONLINE" ? (
              <Video className="h-3.5 w-3.5" />
            ) : (
              <MapPin className="h-3.5 w-3.5" />
            )}
            {event.venue}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-4 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
        <div className="text-left sm:text-right">
          <p className="text-sm font-semibold text-slate-900">
            {event.totalRegistered}
            {event.maxCapacity ? ` / ${event.maxCapacity}` : ""}
          </p>
          <p className="text-xs text-slate-500">registrations</p>
        </div>
      </div>
    </Link>
  );
}

export function DashboardPage() {
  const { organization } = useAuth();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"upcoming" | "past">("upcoming");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest<DashboardResponse>("/api/dashboard");
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const displayedEvents =
    activeTab === "upcoming"
      ? data?.upcomingEvents ?? []
      : data?.pastEvents ?? [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Organization Header + Quick Action */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            {organization?.logoUrl ? (
              <img
                src={resolveAssetUrl(organization.logoUrl)}
                alt={organization.name}
                className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Building2 className="h-7 w-7" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold text-slate-900 sm:text-2xl">
                {organization?.name}
              </h1>
              <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                {organization?.description}
              </p>
            </div>
          </div>

          <Link
            to="/events/new"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create New Event
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500 shadow-sm">
            <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-600" />
            <span className="text-sm font-medium">Loading dashboard metrics...</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 sm:flex-row sm:items-center">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadDashboard}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* Summary Metrics */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-600">Total Events Created</p>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Calendar className="h-5 w-5" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-bold text-slate-900">
                  {data?.stats.totalEvents ?? 0}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-600">Total Active Events</p>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <CalendarCheck className="h-5 w-5" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-bold text-slate-900">
                  {data?.stats.totalActiveEvents ?? 0}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-600">Total Registrations</p>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <Users className="h-5 w-5" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-bold text-slate-900">
                  {data?.stats.totalRegistrations ?? 0}
                </p>
              </div>
            </div>

            {/* Upcoming & Past Events + Recent Registrations */}
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                  <h2 className="text-lg font-semibold text-slate-900">Events</h2>
                  <div className="inline-flex rounded-xl bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab("upcoming")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        activeTab === "upcoming"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Upcoming ({data?.upcomingEvents.length ?? 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("past")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        activeTab === "past"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Past ({data?.pastEvents.length ?? 0})
                    </button>
                  </div>
                </div>

                {displayedEvents.length === 0 ? (
                  <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
                    <Calendar className="h-9 w-9 text-slate-400" />
                    <h3 className="mt-3 text-sm font-semibold text-slate-900">
                      {activeTab === "upcoming"
                        ? "No upcoming events"
                        : "No past events"}
                    </h3>
                    <p className="mt-1 max-w-xs text-xs text-slate-500">
                      {activeTab === "upcoming"
                        ? "Create your first event to start building its landing page and collecting registrations."
                        : "Events whose dates have passed will appear here."}
                    </p>
                    {activeTab === "upcoming" && (
                      <Link
                        to="/events/new"
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Create Event
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {displayedEvents.map((event) => (
                      <EventCard key={event.id} event={event} />
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Recent Registrations
                  </h2>
                  <Ticket className="h-4 w-4 text-slate-400" />
                </div>

                {!data || data.recentRegistrations.length === 0 ? (
                  <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-12 text-center">
                    <Users className="h-9 w-9 text-slate-400" />
                    <h3 className="mt-3 text-sm font-semibold text-slate-900">
                      No registrations yet
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Once participants register for your published events, recent sign-ups will appear here.
                    </p>
                  </div>
                ) : (
                  <ul className="mt-4 divide-y divide-slate-100">
                    {data.recentRegistrations.map((reg) => (
                      <li key={reg.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {reg.participantName}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {reg.participantEmail}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                            {reg.ticketCategoryName}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                          <span className="truncate">{reg.eventName}</span>
                          <span>{formatDate(reg.createdAt)}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
