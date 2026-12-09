import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Ban,
  Building2,
  Calendar,
  CheckCircle2,
  Loader2,
  LogOut,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";

interface AdminOrgItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
  eventCount: number;
  createdAt: string;
}

interface AdminEventItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  date: string;
  mode: string;
  venue: string;
  status: string;
  isTakenDown: boolean;
  takenDownReason: string;
  totalRegistered: number;
  maxCapacity: number | null;
  organizationName: string;
  organizationEmail: string;
  organizationActive: boolean;
}

interface AdminOverviewResponse {
  stats: {
    totalOrganizations: number;
    totalEvents: number;
    totalRegistrations: number;
  };
  organizations: AdminOrgItem[];
  events: AdminEventItem[];
}

export function AdminDashboardPage() {
  const navigate = useNavigate();

  const [adminEmail, setAdminEmail] = useState("");
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [takedownTarget, setTakedownTarget] = useState<AdminEventItem | null>(null);
  const [takedownReason, setTakedownReason] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [meRes, overviewRes] = await Promise.all([
        apiRequest<{ admin: { email: string } }>("/api/admin/me"),
        apiRequest<AdminOverviewResponse>("/api/admin/overview"),
      ]);
      setAdminEmail(meRes.admin.email);
      setData(overviewRes);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        navigate("/admin/login", { replace: true });
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load admin overview.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function handleLogout() {
    try {
      await apiRequest("/api/admin/logout", { method: "POST" });
      navigate("/admin/login", { replace: true });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Logout failed.");
    }
  }

  async function handleToggleOrg(org: AdminOrgItem) {
    setBusyId(`org-${org.id}`);
    setActionError("");
    try {
      await apiRequest(`/api/admin/organizations/${org.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !org.isActive }),
      });
      await loadOverview();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update organization status."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleTakedown(eventId: string, isTakenDown: boolean, reason?: string) {
    setBusyId(`ev-${eventId}`);
    setActionError("");
    try {
      await apiRequest(`/api/admin/events/${eventId}/takedown`, {
        method: "PATCH",
        body: JSON.stringify({ isTakenDown, reason }),
      });
      setTakedownTarget(null);
      setTakedownReason("");
      await loadOverview();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update event status."
      );
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-slate-900" />
        <span className="text-sm font-medium">Loading platform admin panel...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/images/eventflow-logo.png"
              alt="EventFlow"
              className="h-10 w-auto object-contain"
            />
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/30 bg-indigo-500/20 px-2.5 py-0.5 text-xs font-semibold text-indigo-200">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-300" />
              Admin
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-slate-300 sm:inline">
              {adminEmail}
            </span>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {error ? (
          <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : data ? (
          <>
            {actionError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {actionError}
              </div>
            )}

            {/* Platform Stats */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-600">
                    Total Organizations
                  </p>
                  <Building2 className="h-5 w-5 text-indigo-600" />
                </div>
                <p className="mt-3 text-3xl font-bold text-slate-900">
                  {data.stats.totalOrganizations}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-600">Total Events</p>
                  <Calendar className="h-5 w-5 text-emerald-600" />
                </div>
                <p className="mt-3 text-3xl font-bold text-slate-900">
                  {data.stats.totalEvents}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-600">
                    Total Registrations (Platform)
                  </p>
                  <Users className="h-5 w-5 text-amber-600" />
                </div>
                <p className="mt-3 text-3xl font-bold text-slate-900">
                  {data.stats.totalRegistrations}
                </p>
              </div>
            </div>

            {/* All Organizations */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">
                Organizations ({data.organizations.length})
              </h2>

              {data.organizations.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  No organizations registered yet.
                </p>
              ) : (
                <>
                  {/* Mobile cards */}
                  <div className="mt-4 space-y-3 md:hidden">
                    {data.organizations.map((org) => (
                      <div
                        key={org.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {org.name}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {org.email}
                            </p>
                          </div>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              org.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {org.isActive ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <Ban className="h-3 w-3" />
                            )}
                            {org.isActive ? "Active" : "Deactivated"}
                          </span>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3 text-xs text-slate-600">
                          <div>
                            <span>{org.phone}</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span>{org.eventCount} events</span>
                          </div>
                          <button
                            type="button"
                            disabled={busyId === `org-${org.id}`}
                            onClick={() => void handleToggleOrg(org)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-60 ${
                              org.isActive
                                ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                                : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {busyId === `org-${org.id}`
                              ? "Updating..."
                              : org.isActive
                                ? "Deactivate"
                                : "Activate"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="mt-4 hidden overflow-x-auto md:block">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600">
                          <th className="px-3 py-2.5 font-semibold">Organization</th>
                          <th className="px-3 py-2.5 font-semibold">Phone</th>
                          <th className="px-3 py-2.5 font-semibold">Events</th>
                          <th className="px-3 py-2.5 font-semibold">Status</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.organizations.map((org) => (
                          <tr key={org.id} className="hover:bg-slate-50">
                            <td className="px-3 py-3">
                              <p className="font-semibold text-slate-900">{org.name}</p>
                              <p className="text-slate-500">{org.email}</p>
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-slate-700">
                              {org.phone}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-slate-700">
                              {org.eventCount}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                                  org.isActive
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-rose-50 text-rose-700"
                                }`}
                              >
                                {org.isActive ? (
                                  <CheckCircle2 className="h-3 w-3" />
                                ) : (
                                  <Ban className="h-3 w-3" />
                                )}
                                {org.isActive ? "Active" : "Deactivated"}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-right">
                              <button
                                type="button"
                                disabled={busyId === `org-${org.id}`}
                                onClick={() => void handleToggleOrg(org)}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-60 ${
                                  org.isActive
                                    ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                                    : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                }`}
                              >
                                {busyId === `org-${org.id}`
                                  ? "Updating..."
                                  : org.isActive
                                    ? "Deactivate"
                                    : "Activate"}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>

            {/* All Events */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">
                All Events ({data.events.length})
              </h2>

              {takedownTarget && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4">
                  <p className="text-sm font-semibold text-rose-900">
                    Take down &ldquo;{takedownTarget.name}&rdquo;?
                  </p>
                  <p className="mt-0.5 text-xs text-rose-700">
                    Taking down this event immediately removes its public page and stops registrations.
                  </p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={takedownReason}
                      onChange={(e) => setTakedownReason(e.target.value)}
                      placeholder="Optional reason (e.g. Reported spam or inappropriate content)"
                      className="flex-1 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTakedownTarget(null);
                          setTakedownReason("");
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busyId === `ev-${takedownTarget.id}`}
                        onClick={() =>
                          void handleTakedown(
                            takedownTarget.id,
                            true,
                            takedownReason.trim()
                          )
                        }
                        className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        Confirm Take Down
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {data.events.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  No events created on the platform yet.
                </p>
              ) : (
                <>
                  {/* Mobile cards */}
                  <div className="mt-4 space-y-3 md:hidden">
                    {data.events.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {ev.name}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              /{ev.slug} · {ev.category}
                            </p>
                          </div>
                          {ev.isTakenDown ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                              <Ban className="h-3 w-3" />
                              Taken Down
                            </span>
                          ) : (
                            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                              {ev.status}
                            </span>
                          )}
                        </div>
                        <div className="mt-2 text-xs text-slate-600">
                          <p className="font-medium text-slate-800">{ev.organizationName}</p>
                          <p className="text-slate-500">{ev.organizationEmail}</p>
                        </div>
                        {ev.isTakenDown && ev.takenDownReason && (
                          <p className="mt-2 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700">
                            {ev.takenDownReason}
                          </p>
                        )}
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3">
                          <span className="text-xs text-slate-600">
                            Registrations: {ev.totalRegistered}
                            {ev.maxCapacity ? ` / ${ev.maxCapacity}` : ""}
                          </span>
                          {ev.isTakenDown ? (
                            <button
                              type="button"
                              disabled={busyId === `ev-${ev.id}`}
                              onClick={() => void handleTakedown(ev.id, false)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Restore
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === `ev-${ev.id}`}
                              onClick={() => {
                                setTakedownTarget(ev);
                                setTakedownReason("");
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Take Down
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="mt-4 hidden overflow-x-auto md:block">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600">
                          <th className="px-3 py-2.5 font-semibold">Event</th>
                          <th className="px-3 py-2.5 font-semibold">Organization</th>
                          <th className="px-3 py-2.5 font-semibold">Registrations</th>
                          <th className="px-3 py-2.5 font-semibold">Status</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Moderation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.events.map((ev) => (
                          <tr key={ev.id} className="hover:bg-slate-50">
                            <td className="px-3 py-3">
                              <p className="font-semibold text-slate-900">{ev.name}</p>
                              <p className="text-slate-500">
                                /{ev.slug} · {ev.category}
                              </p>
                            </td>
                            <td className="px-3 py-3">
                              <p className="font-medium text-slate-900">
                                {ev.organizationName}
                              </p>
                              <p className="text-slate-500">{ev.organizationEmail}</p>
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-slate-700">
                              {ev.totalRegistered}
                              {ev.maxCapacity ? ` / ${ev.maxCapacity}` : ""}
                            </td>
                            <td className="px-3 py-3">
                              {ev.isTakenDown ? (
                                <div>
                                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 font-semibold text-rose-700">
                                    <Ban className="h-3 w-3" />
                                    Taken Down
                                  </span>
                                  {ev.takenDownReason && (
                                    <p className="mt-1 max-w-[200px] truncate text-[11px] text-rose-600">
                                      {ev.takenDownReason}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                                  {ev.status}
                                </span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-right">
                              {ev.isTakenDown ? (
                                <button
                                  type="button"
                                  disabled={busyId === `ev-${ev.id}`}
                                  onClick={() => void handleTakedown(ev.id, false)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  Restore
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busyId === `ev-${ev.id}`}
                                  onClick={() => {
                                    setTakedownTarget(ev);
                                    setTakedownReason("");
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                  Take Down
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}
