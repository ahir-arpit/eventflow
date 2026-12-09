import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Upload,
  Video,
  X,
} from "lucide-react";
import { resolveAssetUrl } from "@/lib/api";
import type { EventMode } from "@/types/event";

const EVENT_CATEGORIES = [
  "Conference",
  "Workshop",
  "Hackathon",
  "Tech Fest",
  "Seminar",
  "Meetup",
  "Webinar",
  "Cultural",
  "Sports",
  "Other",
];

export interface EventFormInitialValues {
  name?: string;
  description?: string;
  category?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  mode?: EventMode;
  venue?: string;
  organizerName?: string;
  organizerDetails?: string;
  contactEmail?: string;
  contactPhone?: string;
  bannerUrl?: string;
  logoUrl?: string;
}

interface EventFormProps {
  initialValues: EventFormInitialValues;
  submitLabel: string;
  submittingLabel: string;
  onSubmit: (formData: FormData) => Promise<void>;
  onCancel?: () => void;
}

const STEPS = [
  { id: 1, title: "Basic Details" },
  { id: 2, title: "Organizer & Contact" },
  { id: 3, title: "Event Media" },
];

export function EventForm({
  initialValues,
  submitLabel,
  submittingLabel,
  onSubmit,
  onCancel,
}: EventFormProps) {
  const [step, setStep] = useState(1);

  const [name, setName] = useState(initialValues.name || "");
  const [category, setCategory] = useState(initialValues.category || "Conference");
  const [description, setDescription] = useState(initialValues.description || "");
  const [date, setDate] = useState(
    initialValues.date ? initialValues.date.slice(0, 10) : ""
  );
  const [startTime, setStartTime] = useState(initialValues.startTime || "10:00");
  const [endTime, setEndTime] = useState(initialValues.endTime || "17:00");
  const [mode, setMode] = useState<EventMode>(initialValues.mode || "OFFLINE");
  const [venue, setVenue] = useState(initialValues.venue || "");

  const [organizerName, setOrganizerName] = useState(
    initialValues.organizerName || ""
  );
  const [organizerDetails, setOrganizerDetails] = useState(
    initialValues.organizerDetails || ""
  );
  const [contactEmail, setContactEmail] = useState(initialValues.contactEmail || "");
  const [contactPhone, setContactPhone] = useState(initialValues.contactPhone || "");

  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string>(
    resolveAssetUrl(initialValues.bannerUrl)
  );
  const [removeBanner, setRemoveBanner] = useState(false);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>(
    resolveAssetUrl(initialValues.logoUrl)
  );
  const [removeLogo, setRemoveLogo] = useState(false);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (bannerPreview.startsWith("blob:")) URL.revokeObjectURL(bannerPreview);
    };
  }, [bannerPreview]);

  useEffect(() => {
    return () => {
      if (logoPreview.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
    };
  }, [logoPreview]);

  function handleImageSelect(
    e: ChangeEvent<HTMLInputElement>,
    kind: "banner" | "logo"
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WEBP, GIF).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image file size must be 5MB or less.");
      return;
    }
    setError("");
    const blobUrl = URL.createObjectURL(file);
    if (kind === "banner") {
      if (bannerPreview.startsWith("blob:")) URL.revokeObjectURL(bannerPreview);
      setBannerFile(file);
      setBannerPreview(blobUrl);
      setRemoveBanner(false);
    } else {
      if (logoPreview.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
      setLogoFile(file);
      setLogoPreview(blobUrl);
      setRemoveLogo(false);
    }
  }

  function validateStep(targetStep: number): string | null {
    if (targetStep === 1) {
      if (name.trim().length < 3) return "Event name must be at least 3 characters.";
      if (!category.trim()) return "Please select an event category.";
      if (description.trim().length < 10) {
        return "Event description must be at least 10 characters.";
      }
      if (!date) return "Please select an event date.";
      if (!startTime || !endTime) return "Please specify both start and end times.";
      if (endTime <= startTime) return "End time must be after start time.";
      if (venue.trim().length < 3) {
        return mode === "ONLINE"
          ? "Please enter the online platform or meeting link."
          : "Please enter the event venue/location.";
      }
    }
    if (targetStep === 2) {
      if (organizerName.trim().length < 2) return "Organizer name is required.";
      if (organizerDetails.trim().length < 5) {
        return "Organizer details must be at least 5 characters.";
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
        return "Please enter a valid contact email.";
      }
      if (!/^[0-9+\-\s()]{7,20}$/.test(contactPhone.trim())) {
        return "Please enter a valid contact phone number.";
      }
    }
    return null;
  }

  function handleNext() {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setStep((s) => Math.min(3, s + 1));
  }

  async function submitEvent() {
    const err1 = validateStep(1);
    if (err1) {
      setStep(1);
      setError(err1);
      return;
    }
    const err2 = validateStep(2);
    if (err2) {
      setStep(2);
      setError(err2);
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("category", category.trim());
      formData.append("description", description.trim());
      formData.append("date", date);
      formData.append("startTime", startTime);
      formData.append("endTime", endTime);
      formData.append("mode", mode);
      formData.append("venue", venue.trim());
      formData.append("organizerName", organizerName.trim());
      formData.append("organizerDetails", organizerDetails.trim());
      formData.append("contactEmail", contactEmail.trim());
      formData.append("contactPhone", contactPhone.trim());
      if (bannerFile) formData.append("banner", bannerFile);
      else if (removeBanner) formData.append("removeBanner", "true");
      if (logoFile) formData.append("logo", logoFile);
      else if (removeLogo) formData.append("removeLogo", "true");

      await onSubmit(formData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save event.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (step < 3) {
      handleNext();
      return;
    }
    void submitEvent();
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      {/* Stepper */}
      <div className="mb-8 flex items-center justify-between gap-2 border-b border-slate-200 pb-6">
        {STEPS.map((item) => {
          const isCurrent = step === item.id;
          const isCompleted = step > item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id < step) {
                  setError("");
                  setStep(item.id);
                }
              }}
              className={`flex flex-1 items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors ${
                isCurrent
                  ? "bg-indigo-50 text-indigo-700"
                  : isCompleted
                    ? "text-emerald-700 hover:bg-slate-50"
                    : "text-slate-400"
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  isCurrent
                    ? "bg-indigo-600 text-white"
                    : isCompleted
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 text-slate-600"
                }`}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : item.id}
              </span>
              <span
                className={`text-xs font-semibold sm:text-sm ${
                  isCurrent ? "inline" : "hidden sm:inline"
                }`}
              >
                {item.title}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Step 1: Basic Details */}
      {step === 1 && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Event Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. TechFest 2027"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Event Mode <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode("OFFLINE")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                    mode === "OFFLINE"
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <MapPin className="h-4 w-4" />
                  Offline
                </button>
                <button
                  type="button"
                  onClick={() => setMode("ONLINE")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                    mode === "ONLINE"
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Video className="h-4 w-4" />
                  Online
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what your event is about, who should attend, and key highlights..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Start Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                End Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              {mode === "ONLINE" ? "Online Platform / Link" : "Venue / Location"}{" "}
              <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder={
                mode === "ONLINE"
                  ? "e.g. Zoom / Google Meet link or platform details"
                  : "e.g. Main Auditorium, City Convention Center"
              }
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>
      )}

      {/* Step 2: Organizer & Contact */}
      {step === 2 && (
        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Organizer Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={organizerName}
              onChange={(e) => setOrganizerName(e.target.value)}
              placeholder="e.g. TechFest Committee"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Organizer Details <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={organizerDetails}
              onChange={(e) => setOrganizerDetails(e.target.value)}
              placeholder="Brief info about the organizing team or host..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Contact Email <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="contact@example.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Contact Phone <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Event Media */}
      {step === 3 && (
        <div className="space-y-6">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Event Banner
            </label>
            {bannerPreview ? (
              <div className="relative overflow-hidden rounded-2xl border border-slate-200">
                <img
                  src={bannerPreview}
                  alt="Event banner preview"
                  className="h-52 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (bannerPreview.startsWith("blob:")) {
                      URL.revokeObjectURL(bannerPreview);
                    }
                    setBannerFile(null);
                    setBannerPreview("");
                    setRemoveBanner(true);
                  }}
                  className="absolute right-3 top-3 rounded-lg bg-slate-900/70 p-1.5 text-white hover:bg-slate-900"
                  title="Remove banner"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                <ImageIcon className="h-9 w-9" />
                <p className="mt-2 text-xs">Recommended 16:9 banner image (max 5MB)</p>
              </div>
            )}

            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <Upload className="h-4 w-4" />
              <span>{bannerPreview ? "Change Event Banner" : "Upload Event Banner"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => handleImageSelect(e, "banner")}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Event Logo
            </label>
            <div className="flex items-center gap-4">
              {logoPreview ? (
                <div className="relative">
                  <img
                    src={logoPreview}
                    alt="Event logo preview"
                    className="h-20 w-20 rounded-2xl border border-slate-200 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (logoPreview.startsWith("blob:")) {
                        URL.revokeObjectURL(logoPreview);
                      }
                      setLogoFile(null);
                      setLogoPreview("");
                      setRemoveLogo(true);
                    }}
                    className="absolute -right-2 -top-2 rounded-full bg-slate-900 p-1 text-white"
                    title="Remove logo"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                  <ImageIcon className="h-7 w-7" />
                </div>
              )}

              <div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  <Upload className="h-4 w-4" />
                  <span>{logoPreview ? "Change Event Logo" : "Upload Event Logo"}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={(e) => handleImageSelect(e, "logo")}
                    className="hidden"
                  />
                </label>
                <p className="mt-1.5 text-xs text-slate-500">
                  Optional. PNG, JPG, WEBP, or GIF up to 5MB.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Footer */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6">
        <div className="flex items-center gap-2">
          {step > 1 && (
            <button
              type="button"
              onClick={() => {
                setError("");
                setStep((s) => s - 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          )}
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
          )}
        </div>

        {step < 3 ? (
          <button
            key="next-step-btn"
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            Next Step
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            key="submit-event-btn"
            type="button"
            onClick={() => void submitEvent()}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? submittingLabel : submitLabel}
          </button>
        )}
      </div>
    </form>
  );
}
