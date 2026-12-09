import { useEffect, useState } from "react";
import { Building2, Calendar, Loader2, Mail, Phone } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { apiRequest, resolveAssetUrl } from "@/lib/api";

interface EventSummary {
  _id: string;
  name: string;
  status: string;
  date: string;
  slug: string;
}

export function DashboardPage() {
  const { organization } = useAuth();
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadEvents() {
      try {
        const data = await apiRequest<{ events: EventSummary[] }>("/api/events");
        if (active) {
          setEvents(data.events);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load events.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    void loadEvents();
    return () => {
      active = false;
    };
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              {organization?.logoUrl ? (
                <img
                  src={resolveAssetUrl(organization.logoUrl)}
                  alt={organization.name}
                  className="h-16 w-16 shrink-0 rounded-2xl border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <Building2 className="h-8 w-8" />
                </div>
              )}

              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  {organization?.name}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  {organization?.description}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    {organization?.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" />
                    {organization?.phone}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Your Events</h2>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              {events.length} total
            </span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
              <span className="text-sm">Loading organization events...</span>
            </div>
          ) : error ? (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : events.length === 0 ? (
            <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
              <Calendar className="h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                No events created yet
              </h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Your organization dashboard is isolated and ready. Event creation and dashboard stats will be added in the next phase.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-200">
              {events.map((event) => (
                <li key={event._id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{event.name}</p>
                    <p className="text-xs text-slate-500">/{event.slug}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                    {event.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
