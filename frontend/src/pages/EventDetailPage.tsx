import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Check,
  ClipboardList,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  Globe,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Paintbrush,
  Phone,
  RefreshCw,
  Rocket,
  Ticket,
  Trash2,
  User,
  Users,
  Video,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { EventForm } from "@/components/EventForm";
import { apiRequest, resolveAssetUrl } from "@/lib/api";
import type { EventAvailability, EventDetail, EventDetailResponse } from "@/types/event";

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [availability, setAvailability] = useState<EventAvailability | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  const loadEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest<EventDetailResponse>(`/api/events/${id}`);
      setEvent(res.event);
      setAvailability(res.availability || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load event.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  async function handleUpdate(formData: FormData) {
    if (!id) return;
    const res = await apiRequest<{ event: EventDetail }>(`/api/events/${id}`, {
      method: "PUT",
      body: formData,
    });
    setEvent(res.event);
    setEditing(false);
    setConfirmingDelete(false);
    setDeleteError("");
  }

  async function handleDelete() {
    if (!id) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await apiRequest<{ message: string }>(`/api/events/${id}`, {
        method: "DELETE",
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Failed to delete event.");
      setDeleting(false);
    }
  }

  async function handleStatusChange(nextStatus: "DRAFT" | "PUBLISHED" | "CLOSED") {
    if (!id) return;
    setUpdatingStatus(true);
    setStatusError("");
    try {
      const res = await apiRequest<EventDetailResponse>(`/api/events/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setEvent(res.event);
      if (res.availability) setAvailability(res.availability);
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : "Failed to update event status."
      );
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleCopyPublicLink() {
    if (!event) return;
    const url = `${window.location.origin}/event/${event.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setStatusError(`Copy failed. Public URL: ${url}`);
    }
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>

          {event && !editing && (
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/events/${event._id}/manage`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
              >
                <Users className="h-4 w-4" />
                Manage &amp; Participants
              </Link>
              <Link
                to={`/events/${event._id}/landing`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                <Paintbrush className="h-4 w-4" />
                Landing Page Builder
              </Link>
              <Link
                to={`/events/${event._id}/form`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <ClipboardList className="h-4 w-4" />
                Form Builder
              </Link>
              <Link
                to={`/events/${event._id}/tickets`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Ticket className="h-4 w-4" />
                Tickets &amp; Capacity
              </Link>
              <Link
                to={`/events/${event._id}/preview`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Eye className="h-4 w-4" />
                Preview Page
              </Link>
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setConfirmingDelete(false);
                  setDeleteError("");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-4 w-4" />
                Edit Event Details
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500 shadow-sm">
            <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-600" />
            <span className="text-sm font-medium">Loading event...</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 sm:flex-row sm:items-center">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadEvent()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : event ? (
          editing ? (
            <div className="space-y-6">
              <EventForm
                key={event.updatedAt}
                initialValues={{
                  name: event.name,
                  description: event.description,
                  category: event.category,
                  date: event.date,
                  startTime: event.startTime,
                  endTime: event.endTime,
                  mode: event.mode,
                  venue: event.venue,
                  organizerName: event.organizerName,
                  organizerDetails: event.organizerDetails,
                  contactEmail: event.contactEmail,
                  contactPhone: event.contactPhone,
                  bannerUrl: event.bannerUrl,
                  logoUrl: event.logoUrl,
                }}
                submitLabel="Save Changes"
                submittingLabel="Saving..."
                onSubmit={handleUpdate}
                onCancel={() => {
                  setEditing(false);
                  setConfirmingDelete(false);
                  setDeleteError("");
                }}
              />

              <div className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-base font-semibold text-rose-700">
                      Delete Event
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Permanently delete this event, its ticket categories, and registrations.
                    </p>
                  </div>

                  {!confirmingDelete && (
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(true)}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete Event
                    </button>
                  )}
                </div>

                {deleteError && (
                  <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {deleteError}
                  </div>
                )}

                {confirmingDelete && (
                  <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center">
                    <p className="text-sm font-medium text-rose-800">
                      Are you sure you want to delete &ldquo;{event.name}&rdquo;? This action cannot be undone.
                    </p>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmingDelete(false)}
                        className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => void handleDelete()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {deleting ? "Deleting..." : "Confirm Delete"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Publishing & Public Link */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Publishing &amp; Public Link
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {event.status === "PUBLISHED"
                        ? "Your event landing page is live and accepting registrations."
                        : event.status === "CLOSED"
                          ? "Your event page is visible, and registrations are closed."
                          : "Publish your event to make its public URL accessible without login."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {event.status === "DRAFT" && (
                      <button
                        type="button"
                        disabled={updatingStatus}
                        onClick={() => void handleStatusChange("PUBLISHED")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {updatingStatus ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Rocket className="h-3.5 w-3.5" />
                        )}
                        Publish Event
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
                      <>
                        <button
                          type="button"
                          disabled={updatingStatus}
                          onClick={() => void handleStatusChange("PUBLISHED")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <Rocket className="h-3.5 w-3.5" />
                          Reopen Registrations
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
                  </div>
                </div>

                {statusError && (
                  <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                    {statusError}
                  </div>
                )}

                <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-2 text-xs text-slate-700">
                    <Globe className="h-4 w-4 shrink-0 text-indigo-600" />
                    <span className="truncate font-mono">
                      {`${window.location.origin}/event/${event.slug}`}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyPublicLink()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy Link
                        </>
                      )}
                    </button>

                    {(event.status === "PUBLISHED" || event.status === "CLOSED") && (
                      <a
                        href={`/event/${event.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open Public Page
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Banner & Header */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {event.bannerUrl && (
                  <img
                    src={resolveAssetUrl(event.bannerUrl)}
                    alt={event.name}
                    className="h-56 w-full object-cover"
                  />
                )}
                <div className="p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-4">
                      {event.logoUrl && (
                        <img
                          src={resolveAssetUrl(event.logoUrl)}
                          alt={`${event.name} logo`}
                          className="h-16 w-16 shrink-0 rounded-2xl border border-slate-200 object-cover"
                        />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h1 className="text-2xl font-bold text-slate-900">
                            {event.name}
                          </h1>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {event.status}
                          </span>
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                            {event.category}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-600">{event.description}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 text-sm text-slate-600 sm:grid-cols-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      <span>
                        {new Date(event.date).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          timeZone: "UTC",
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-slate-400" />
                      <span>
                        {event.startTime} – {event.endTime}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {event.mode === "ONLINE" ? (
                        <Video className="h-4 w-4 text-slate-400" />
                      ) : (
                        <MapPin className="h-4 w-4 text-slate-400" />
                      )}
                      <span>
                        {event.mode === "ONLINE" ? "Online: " : "Venue: "}
                        {event.venue}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-slate-400" />
                      <span className="truncate">Slug: /event/{event.slug}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Organizer & Contact */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold text-slate-900">
                  Organizer &amp; Contact Information
                </h2>
                <div className="mt-4 space-y-2 text-sm text-slate-600">
                  <p className="flex items-center gap-2 font-medium text-slate-900">
                    <User className="h-4 w-4 text-slate-400" />
                    {event.organizerName}
                  </p>
                  <p className="pl-6">{event.organizerDetails}</p>
                  <div className="flex flex-wrap gap-6 pt-2 pl-6 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5" />
                      {event.contactEmail}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5" />
                      {event.contactPhone}
                    </span>
                  </div>
                </div>
              </div>

              {/* Ticket Categories Summary */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Ticket Categories &amp; Capacity
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {availability
                        ? `${availability.categories.length} ${
                            availability.categories.length === 1 ? "category" : "categories"
                          } · ${availability.totalRemainingSeats} ${
                            availability.totalRemainingSeats === 1 ? "seat" : "seats"
                          } remaining`
                        : "Configure free ticket passes and capacity limits."}
                    </p>
                  </div>
                  <Link
                    to={`/events/${event._id}/tickets`}
                    className="rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Manage Tickets
                  </Link>
                </div>

                {availability && availability.categories.length > 0 ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {availability.categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                      >
                        <p className="text-sm font-semibold text-slate-900">{cat.name}</p>
                        <p className="mt-1 text-xs text-slate-600">
                          {cat.remainingSeats} / {cat.quantity} seats left
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">
                    No ticket categories configured yet. Add categories like General, Student Pass, or VIP before publishing.
                  </p>
                )}
              </div>
            </div>
          )
        ) : null}
      </div>
    </DashboardLayout>
  );
}
