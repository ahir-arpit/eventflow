import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Eye, Loader2, Paintbrush } from "lucide-react";
import { LandingPageRenderer } from "@/components/LandingPageRenderer";
import { DynamicRegistrationForm } from "@/components/DynamicRegistrationForm";
import { apiRequest } from "@/lib/api";
import { createDefaultFormFields } from "@/lib/formDefaults";
import { createFallbackLandingConfig } from "@/lib/landingDefaults";
import type { EventDetail } from "@/types/event";

export function EventPreviewPage() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest<{ event: EventDetail }>(`/api/events/${id}`);
      setEvent(res.event);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load preview.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
        <span className="text-sm font-medium">Loading landing page preview...</span>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error || "Event not found."}
        </div>
        <Link
          to="/dashboard"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const config = event.landingConfig || createFallbackLandingConfig(event);
  const formFields =
    event.formFields && event.formFields.length > 0
      ? event.formFields
      : createDefaultFormFields();

  return (
    <div className="min-h-screen flex flex-col">
      <div className="sticky top-0 z-40 border-b border-amber-200 bg-amber-50 px-4 py-2.5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-900 sm:text-sm">
            <Eye className="h-4 w-4 shrink-0" />
            <span>
              Preview Mode ({event.status}) — This is how visitors will see your landing page.
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={`/events/${event._id}/landing`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Paintbrush className="h-3.5 w-3.5" />
              Back to Builder
            </Link>
            <Link
              to={`/events/${event._id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Event Overview
            </Link>
          </div>
        </div>
      </div>

      <div className="flex-1">
        <LandingPageRenderer
          event={event}
          config={config}
          registrationSlot={
            <DynamicRegistrationForm
              fields={formFields}
              accentColor={config.theme.primaryColor}
              surfaceColor={config.theme.surfaceColor}
              previewMode
            />
          }
        />
      </div>
    </div>
  );
}
