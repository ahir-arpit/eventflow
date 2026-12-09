import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { TicketCategoriesPanel } from "@/components/TicketCategoriesPanel";
import { apiRequest } from "@/lib/api";
import type {
  EventAvailability,
  EventDetail,
  EventDetailResponse,
} from "@/types/event";

interface EditableCategory {
  key: string;
  id?: string;
  name: string;
  description: string;
  quantity: number;
  registeredCount: number;
}

const QUICK_CATEGORY_PRESETS = [
  { name: "General", description: "Standard free entry pass", quantity: 100 },
  { name: "Student Pass", description: "Valid for students with ID", quantity: 50 },
  { name: "VIP", description: "Priority seating and access", quantity: 20 },
];

export function TicketSettingsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [maxCapacity, setMaxCapacity] = useState<string>("");
  const [registrationStart, setRegistrationStart] = useState<string>("");
  const [registrationEnd, setRegistrationEnd] = useState<string>("");
  const [categories, setCategories] = useState<EditableCategory[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [dirty, setDirty] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest<EventDetailResponse>(`/api/events/${id}`);
      setEvent(res.event);
      setMaxCapacity(
        res.event.maxCapacity != null ? String(res.event.maxCapacity) : ""
      );
      setRegistrationStart(
        res.event.registrationStart ? res.event.registrationStart.slice(0, 10) : ""
      );
      setRegistrationEnd(
        res.event.registrationEnd ? res.event.registrationEnd.slice(0, 10) : ""
      );

      const loadedCats = (res.ticketCategories || []).map((cat) => ({
        key: cat._id,
        id: cat._id,
        name: cat.name,
        description: cat.description || "",
        quantity: cat.quantity,
        registeredCount: cat.registeredCount || 0,
      }));

      setCategories(
        loadedCats.length > 0
          ? loadedCats
          : [
              {
                key: `new-${Date.now()}`,
                name: "General",
                description: "Standard free entry pass",
                quantity: 100,
                registeredCount: 0,
              },
            ]
      );
      setDirty(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load ticket settings.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function markDirty() {
    setDirty(true);
    setSaveMessage("");
    setError("");
  }

  function addPreset(preset: { name: string; description: string; quantity: number }) {
    if (categories.some((c) => c.name.trim().toLowerCase() === preset.name.toLowerCase())) {
      setError(`"${preset.name}" category already exists.`);
      return;
    }
    markDirty();
    setCategories((prev) => [
      ...prev,
      {
        key: `new-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        name: preset.name,
        description: preset.description,
        quantity: preset.quantity,
        registeredCount: 0,
      },
    ]);
  }

  function addCustomCategory() {
    markDirty();
    setCategories((prev) => [
      ...prev,
      {
        key: `new-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        name: "",
        description: "",
        quantity: 50,
        registeredCount: 0,
      },
    ]);
  }

  function moveCategory(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    markDirty();
    setCategories((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  const previewAvailability: EventAvailability = useMemo(() => {
    const parsedMax = maxCapacity.trim() ? Number(maxCapacity) : null;
    const totalReg = event?.totalRegistered || 0;
    const eventCapRem =
      parsedMax !== null && !Number.isNaN(parsedMax)
        ? Math.max(0, parsedMax - totalReg)
        : null;

    const catAvail = categories.map((cat) => {
      const catRem = Math.max(0, (Number(cat.quantity) || 0) - cat.registeredCount);
      const effRem = eventCapRem !== null ? Math.min(catRem, eventCapRem) : catRem;
      return {
        id: cat.key,
        name: cat.name || "Untitled Category",
        description: cat.description,
        quantity: Number(cat.quantity) || 0,
        registeredCount: cat.registeredCount,
        remainingSeats: effRem,
        isAvailable: effRem > 0,
      };
    });

    const sumCatRem = catAvail.reduce(
      (sum, c) => sum + Math.max(0, c.quantity - c.registeredCount),
      0
    );
    const totalRemainingSeats =
      eventCapRem !== null ? Math.min(eventCapRem, sumCatRem) : sumCatRem;

    const now = new Date();
    const startDt = registrationStart
      ? new Date(`${registrationStart}T00:00:00.000Z`)
      : null;
    const endDt = registrationEnd
      ? new Date(`${registrationEnd}T23:59:59.999Z`)
      : null;

    let reason: EventAvailability["reason"] = "OPEN";
    let message = "Registrations are open.";

    if (event?.status === "CANCELLED") {
      reason = "CANCELLED";
      message = "This event has been cancelled.";
    } else if (event?.status === "CLOSED") {
      reason = "CLOSED";
      message = "Registrations have been closed by the organizer.";
    } else if (startDt && now < startDt) {
      reason = "NOT_STARTED";
      const formattedStart = startDt.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
      message = `Registration opens on ${formattedStart}.`;
    } else if (endDt && now > endDt) {
      reason = "ENDED";
      message = "Registration deadline has passed.";
    } else if (catAvail.length === 0) {
      reason = "NO_TICKETS";
      message = "No ticket categories have been configured yet.";
    } else if (totalRemainingSeats <= 0) {
      reason = "SOLD_OUT";
      message = "All seats are filled. Registrations are closed.";
    } else if (event?.status === "DRAFT") {
      reason = "NOT_PUBLISHED";
      message = "This event is not published yet.";
    }

    return {
      isOpen: reason === "OPEN",
      reason,
      message,
      totalRemainingSeats,
      categories: catAvail,
    };
  }, [categories, event, maxCapacity, registrationEnd, registrationStart]);

  async function saveSettings(): Promise<boolean> {
    if (!id) return false;
    if (categories.length === 0) {
      setError("Add at least one ticket category.");
      return false;
    }

    const trimmedNames = categories.map((c) => c.name.trim());
    if (trimmedNames.some((n) => !n)) {
      setError("Every ticket category must have a name.");
      return false;
    }
    if (new Set(trimmedNames.map((n) => n.toLowerCase())).size !== trimmedNames.length) {
      setError("Ticket category names must be unique.");
      return false;
    }
    for (const cat of categories) {
      if (!Number.isInteger(cat.quantity) || cat.quantity < 1) {
        setError(`Seat quantity for "${cat.name}" must be at least 1.`);
        return false;
      }
      if (cat.quantity < cat.registeredCount) {
        setError(
          `"${cat.name}" quantity cannot be less than current registrations (${cat.registeredCount}).`
        );
        return false;
      }
    }

    let parsedMax: number | null = null;
    if (maxCapacity.trim()) {
      parsedMax = Number(maxCapacity.trim());
      if (!Number.isInteger(parsedMax) || parsedMax < 1) {
        setError("Maximum registration limit must be a positive whole number.");
        return false;
      }
      if (parsedMax < (event?.totalRegistered || 0)) {
        setError(
          `Maximum registration limit cannot be less than current registrations (${event?.totalRegistered || 0}).`
        );
        return false;
      }
    }

    if (registrationStart && registrationEnd && registrationEnd < registrationStart) {
      setError("Registration end date must be on or after the start date.");
      return false;
    }

    setError("");
    setSaving(true);
    try {
      const res = await apiRequest<EventDetailResponse>(`/api/events/${id}/tickets`, {
        method: "PUT",
        body: JSON.stringify({
          maxCapacity: parsedMax,
          registrationStart: registrationStart || null,
          registrationEnd: registrationEnd || null,
          categories: categories.map((c) => ({
            id: c.id,
            name: c.name.trim(),
            description: c.description.trim(),
            quantity: c.quantity,
          })),
        }),
      });

      setEvent(res.event);
      setCategories(
        (res.ticketCategories || []).map((cat) => ({
          key: cat._id,
          id: cat._id,
          name: cat.name,
          description: cat.description || "",
          quantity: cat.quantity,
          registeredCount: cat.registeredCount || 0,
        }))
      );
      setDirty(false);
      setSaveMessage("Ticket settings saved.");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save ticket settings.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handlePreview() {
    if (dirty) {
      const ok = await saveSettings();
      if (!ok) return;
    }
    navigate(`/events/${id}/preview`);
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500 shadow-sm">
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-600" />
          <span className="text-sm font-medium">Loading ticket settings...</span>
        </div>
      </DashboardLayout>
    );
  }

  if (!event) {
    return (
      <DashboardLayout>
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
          <span>{error || "Event not found."}</span>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Top Toolbar */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
          <div className="min-w-0">
            <Link
              to={`/events/${event._id}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to {event.name}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                Ticket Categories &amp; Capacity
              </h1>
              {dirty ? (
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                  Unsaved changes
                </span>
              ) : saveMessage ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  <Check className="h-3 w-3" />
                  {saveMessage}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handlePreview()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <Eye className="h-4 w-4" />
              Preview Page
            </button>

            <button
              type="button"
              onClick={() => void saveSettings()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Panel: Capacity, Dates & Categories */}
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">
                Capacity &amp; Registration Window
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Registrations stop automatically when seats run out or the end date passes.
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">
                    Max Registration Limit
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={maxCapacity}
                    onChange={(e) => {
                      markDirty();
                      setMaxCapacity(e.target.value);
                    }}
                    placeholder="No overall cap"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">
                    Registration Start Date
                  </label>
                  <input
                    type="date"
                    value={registrationStart}
                    onChange={(e) => {
                      markDirty();
                      setRegistrationStart(e.target.value);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">
                    Registration End Date
                  </label>
                  <input
                    type="date"
                    value={registrationEnd}
                    onChange={(e) => {
                      markDirty();
                      setRegistrationEnd(e.target.value);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Free Ticket Categories
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Define pass types and seat quantities per category.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addCustomCategory}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Category
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {QUICK_CATEGORY_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => addPreset(preset)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <Plus className="h-3 w-3" />
                    {preset.name}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-3">
                {categories.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                    No ticket categories added. Use the quick presets above or click &ldquo;Add Category&rdquo;.
                  </div>
                ) : (
                  categories.map((cat, idx) => (
                  <div
                    key={cat.key}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2.5">
                      <span className="text-xs font-semibold text-slate-500">
                        Category #{idx + 1}
                        {cat.registeredCount > 0 &&
                          ` · ${cat.registeredCount} registered`}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveCategory(idx, -1)}
                          className="rounded-lg p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === categories.length - 1}
                          onClick={() => moveCategory(idx, 1)}
                          className="rounded-lg p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={cat.registeredCount > 0}
                          onClick={() => {
                            markDirty();
                            setCategories((prev) =>
                              prev.filter((c) => c.key !== cat.key)
                            );
                          }}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                          title={
                            cat.registeredCount > 0
                              ? "Cannot delete category with existing registrations"
                              : "Remove category"
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Category Name
                        </label>
                        <input
                          type="text"
                          value={cat.name}
                          onChange={(e) => {
                            markDirty();
                            setCategories((prev) =>
                              prev.map((c) =>
                                c.key === cat.key
                                  ? { ...c, name: e.target.value }
                                  : c
                              )
                            );
                          }}
                          placeholder="e.g. General, Student Pass, VIP"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Seat Quantity
                        </label>
                        <input
                          type="number"
                          min={Math.max(1, cat.registeredCount)}
                          value={cat.quantity}
                          onChange={(e) => {
                            markDirty();
                            setCategories((prev) =>
                              prev.map((c) =>
                                c.key === cat.key
                                  ? { ...c, quantity: Number(e.target.value) || 0 }
                                  : c
                              )
                            );
                          }}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                        />
                      </div>
                    </div>

                    <div className="mt-2.5">
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Description (optional)
                      </label>
                      <input
                        type="text"
                        value={cat.description}
                        onChange={(e) => {
                          markDirty();
                          setCategories((prev) =>
                            prev.map((c) =>
                              c.key === cat.key
                                ? { ...c, description: e.target.value }
                                : c
                            )
                          );
                        }}
                        placeholder="Who is this pass for?"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                      />
                    </div>
                  </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right Panel: Live Public Availability Preview */}
          <div className="lg:col-span-5">
            <div className="sticky top-20 space-y-3 rounded-2xl border border-slate-200 bg-slate-100 p-3">
              <p className="px-1 text-xs font-semibold text-slate-600">
                Public Seat &amp; Ticket Preview
              </p>
              <TicketCategoriesPanel
                availability={previewAvailability}
                registrationStart={registrationStart || null}
                registrationEnd={registrationEnd || null}
                accentColor={event.landingConfig?.theme.primaryColor}
                previewMode
              />
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
