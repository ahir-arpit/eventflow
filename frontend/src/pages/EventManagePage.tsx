import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Ban,
  ClipboardList,
  Download,
  Edit3,
  Eye,
  Loader2,
  Lock,
  Paintbrush,
  Rocket,
  Search,
  Ticket,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { apiRequest } from "@/lib/api";
import type {
  EventAvailability,
  EventDetail,
  EventDetailResponse,
  EventRegistrationItem,
  EventRegistrationsResponse,
} from "@/types/event";

const API_BASE = import.meta.env.VITE_API_URL || "";

const STATUS_BADGE: Record<EventDetail["status"], string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  PUBLISHED: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
  CLOSED: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
  CANCELLED: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
};

export function EventManagePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [availability, setAvailability] = useState<EventAvailability | null>(null);
  const [registrations, setRegistrations] = useState<EventRegistrationItem[]>([]);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [loading, setLoading] = useState(true);
  const [fetchingList, setFetchingList] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"cancel" | "delete" | null>(
    null
  );
  const [exporting, setExporting] = useState(false);
  const [selectedParticipant, setSelectedParticipant] =
    useState<EventRegistrationItem | null>(null);

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (categoryId) params.set("categoryId", categoryId);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }, [search, categoryId, dateFrom, dateTo]);

  const loadRegistrations = useCallback(
    async (isInitial = false) => {
      if (!id) return;
      if (isInitial) setLoading(true);
      else setFetchingList(true);
      setError("");
      try {
        const res = await apiRequest<EventRegistrationsResponse>(
          `/api/events/${id}/registrations${buildQueryString()}`
        );
        setEvent(res.event);
        setAvailability(res.availability);
        setRegistrations(res.registrations);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load event dashboard."
        );
      } finally {
        setLoading(false);
        setFetchingList(false);
      }
    },
    [id, buildQueryString]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadRegistrations(event === null);
    }, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadRegistrations]);

  async function handleStatusChange(
    nextStatus: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED"
  ) {
    if (!id) return;
    setUpdatingStatus(true);
    setActionError("");
    try {
      const res = await apiRequest<EventDetailResponse>(`/api/events/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setEvent(res.event);
      if (res.availability) setAvailability(res.availability);
      setConfirmAction(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update event status."
      );
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleDeleteEvent() {
    if (!id) return;
    setUpdatingStatus(true);
    setActionError("");
    try {
      await apiRequest<{ message: string }>(`/api/events/${id}`, {
        method: "DELETE",
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete event."
      );
      setUpdatingStatus(false);
    }
  }

  async function handleExportCsv() {
    if (!id || !event) return;
    setExporting(true);
    setActionError("");
    try {
      const res = await fetch(
        `${API_BASE}/api/events/${id}/registrations/export${buildQueryString()}`,
        { credentials: "include" }
      );
      if (!res.ok) {
        throw new Error("Failed to export participants CSV.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${event.slug}-participants.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to export CSV."
      );
    } finally {
      setExporting(false);
    }
  }

  const hasFilters = Boolean(search.trim() || categoryId || dateFrom || dateTo);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500 shadow-sm">
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-600" />
          <span className="text-sm font-medium">
            Loading event management dashboard...
          </span>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !event || !availability) {
    return (
      <DashboardLayout>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error || "Event not found."}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Top Bar & Quick Actions */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="min-w-0">
              <Link
                to={`/events/${event._id}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Event Overview
              </Link>
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                <h1 className="truncate text-2xl font-bold text-slate-900">
                  {event.name}
                </h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[event.status]}`}
                >
                  {event.status}
                </span>
              </div>
            </div>

            {/* Event Edit Links */}
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/events/${event._id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Details
              </Link>
              <Link
                to={`/events/${event._id}/landing`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Paintbrush className="h-3.5 w-3.5" />
                Landing Page
              </Link>
              <Link
                to={`/events/${event._id}/form`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ClipboardList className="h-3.5 w-3.5" />
                Form
              </Link>
              <Link
                to={`/events/${event._id}/tickets`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Ticket className="h-3.5 w-3.5" />
                Tickets
              </Link>
            </div>
          </div>

          {/* Lifecycle Actions */}
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            {event.status !== "PUBLISHED" && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => void handleStatusChange("PUBLISHED")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Rocket className="h-3.5 w-3.5" />
                {event.status === "CLOSED" ? "Reopen Registrations" : "Publish Event"}
              </button>
            )}

            {event.status === "PUBLISHED" && (
              <>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => void handleStatusChange("CLOSED")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Close Registrations
                </button>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => void handleStatusChange("DRAFT")}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  Unpublish
                </button>
              </>
            )}

            {event.status === "CLOSED" && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => void handleStatusChange("DRAFT")}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Unpublish
              </button>
            )}

            {event.status !== "CANCELLED" && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => setConfirmAction("cancel")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
              >
                <Ban className="h-3.5 w-3.5" />
                Cancel Event
              </button>
            )}

            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => setConfirmAction("delete")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Event
            </button>
          </div>

          {actionError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              {actionError}
            </div>
          )}

          {confirmAction && (
            <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center">
              <p className="text-xs font-medium text-rose-800 sm:text-sm">
                {confirmAction === "cancel"
                  ? "Cancel this event? Existing registrations will remain visible, and public registrations will stop."
                  : "Permanently delete this event and all its registrations? This cannot be undone."}
              </p>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => setConfirmAction(null)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  Keep Event
                </button>
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() =>
                    confirmAction === "cancel"
                      ? void handleStatusChange("CANCELLED")
                      : void handleDeleteEvent()
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {updatingStatus && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {confirmAction === "cancel" ? "Confirm Cancel" : "Confirm Delete"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Per-Event Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-600">Total Registrations</p>
              <Users className="h-5 w-5 text-indigo-600" />
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {event.totalRegistered}
            </p>
            {event.maxCapacity && (
              <p className="mt-1 text-xs text-slate-500">
                of {event.maxCapacity} max event limit
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-600">Seats Remaining</p>
              <Ticket className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {availability.totalRemainingSeats}
            </p>
            <p className="mt-1 text-xs text-slate-500">{availability.message}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2 lg:col-span-1">
            <p className="text-sm font-medium text-slate-600">
              Registrations by Category
            </p>
            {availability.categories.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No ticket categories configured.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {availability.categories.map((cat) => {
                  const pct =
                    cat.quantity > 0
                      ? Math.min(100, Math.round((cat.registeredCount / cat.quantity) * 100))
                      : 0;
                  return (
                    <div key={cat.id}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{cat.name}</span>
                        <span className="text-slate-600">
                          {cat.registeredCount} / {cat.quantity} ({cat.remainingSeats} left)
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Participant Management */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Participants ({registrations.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Search, filter, view full responses, or export participant records to CSV.
              </p>
            </div>

            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExportCsv()}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              Export CSV
            </button>
          </div>

          {/* Search & Filters */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, or phone..."
                className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">All Ticket Categories</option>
              {availability.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              title="From registration date"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
            />

            <div className="flex gap-2">
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                title="To registration date"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCategoryId("");
                    setDateFrom("");
                    setDateTo("");
                  }}
                  className="shrink-0 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Participants List */}
          {fetchingList ? (
            <div className="flex items-center justify-center py-12 text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
              <span className="text-xs font-medium">Filtering participants...</span>
            </div>
          ) : registrations.length === 0 ? (
            <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
              <Users className="h-9 w-9 text-slate-400" />
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                {hasFilters
                  ? "No participants match your filters"
                  : "No participants registered yet"}
              </h3>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                {hasFilters
                  ? "Try clearing or adjusting your search query, ticket category, or date range."
                  : "Share your public event link once published to collect registrations."}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="mt-4 space-y-3 md:hidden">
                {registrations.map((reg) => (
                  <div
                    key={reg.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-bold text-indigo-700">
                          {reg.registrationCode}
                        </span>
                        <p className="text-sm font-semibold text-slate-900">
                          {reg.participantName}
                        </p>
                      </div>
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                        {reg.ticketCategoryName}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {reg.participantEmail || "—"} · {reg.participantPhone || "—"}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500">
                        {new Date(reg.createdAt).toLocaleDateString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedParticipant(reg)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="mt-5 hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600">
                      <th className="px-3 py-2.5 font-semibold">Reg ID</th>
                      <th className="px-3 py-2.5 font-semibold">Participant</th>
                      <th className="px-3 py-2.5 font-semibold">Phone</th>
                      <th className="px-3 py-2.5 font-semibold">Ticket</th>
                      <th className="px-3 py-2.5 font-semibold">Registered On</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {registrations.map((reg) => (
                      <tr key={reg.id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-3 py-3 font-mono font-semibold text-indigo-700">
                          {reg.registrationCode}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-slate-900">
                            {reg.participantName}
                          </p>
                          <p className="text-slate-500">
                            {reg.participantEmail || "—"}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-700">
                          {reg.participantPhone || "—"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3">
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                            {reg.ticketCategoryName}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                          {new Date(reg.createdAt).toLocaleDateString(undefined, {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedParticipant(reg)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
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
      </div>

      {/* Participant Full Details Modal */}
      {selectedParticipant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-indigo-700">
                  {selectedParticipant.registrationCode}
                </span>
                <h3 className="mt-1 text-lg font-bold text-slate-900">
                  {selectedParticipant.participantName}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedParticipant.ticketCategoryName} · Registered{" "}
                  {new Date(selectedParticipant.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              {Object.entries(selectedParticipant.responses || {}).map(
                ([label, value]) => (
                  <div
                    key={label}
                    className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:gap-4"
                  >
                    <dt className="font-medium text-slate-500">{label}</dt>
                    <dd className="text-slate-900 sm:text-right">
                      {Array.isArray(value)
                        ? value.length > 0
                          ? value.join(", ")
                          : "—"
                        : String(value) || "—"}
                    </dd>
                  </div>
                )
              )}
            </dl>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
