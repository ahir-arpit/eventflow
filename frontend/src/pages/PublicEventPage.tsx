import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarX2, Info, Loader2 } from "lucide-react";
import { LandingPageRenderer } from "@/components/LandingPageRenderer";
import { DynamicRegistrationForm } from "@/components/DynamicRegistrationForm";
import { TicketCategoriesPanel } from "@/components/TicketCategoriesPanel";
import { apiRequest } from "@/lib/api";
import { createDefaultFormFields } from "@/lib/formDefaults";
import { createFallbackLandingConfig } from "@/lib/landingDefaults";
import type { EventAvailability, EventDetail } from "@/types/event";

interface PublicEventResponse {
  event: EventDetail;
  availability: EventAvailability;
}

export function PublicEventPage() {
  const { slug } = useParams<{ slug: string }>();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [availability, setAvailability] = useState<EventAvailability | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ticketError, setTicketError] = useState("");
  const [pendingNotice, setPendingNotice] = useState(false);

  const loadPublicEvent = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest<PublicEventResponse>(
        `/api/public/events/${encodeURIComponent(slug)}`
      );
      setEvent(res.event);
      setAvailability(res.availability);
      const firstOpen = res.availability.categories.find((c) => c.isAvailable);
      setSelectedCategoryId(firstOpen ? firstOpen.id : "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Event not found or not published."
      );
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadPublicEvent();
  }, [loadPublicEvent]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-600" />
        <span className="text-sm font-medium">Loading event page...</span>
      </div>
    );
  }

  if (error || !event || !availability) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <CalendarX2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Event Not Available
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {error || "This event link is invalid or has not been published yet."}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to EventFlow
          </Link>
        </div>
      </div>
    );
  }

  const config = event.landingConfig || createFallbackLandingConfig(event);
  const formFields =
    event.formFields && event.formFields.length > 0
      ? event.formFields
      : createDefaultFormFields();

  async function handleRegistrationSubmit(
    _values: Record<string, string | string[]>
  ) {
    setTicketError("");
    setPendingNotice(false);
    if (!selectedCategoryId) {
      setTicketError("Please select an available ticket category above.");
      return;
    }
    setPendingNotice(true);
  }

  return (
    <div className="min-h-screen">
      <LandingPageRenderer
        event={event}
        config={config}
        registrationSlot={
          <div id="register" className="space-y-6">
            <TicketCategoriesPanel
              availability={availability}
              registrationStart={event.registrationStart}
              registrationEnd={event.registrationEnd}
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={(catId) => {
                setSelectedCategoryId(catId);
                setTicketError("");
                setPendingNotice(false);
              }}
              accentColor={config.theme.primaryColor}
              surfaceColor={config.theme.surfaceColor}
            />

            {ticketError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {ticketError}
              </div>
            )}

            {pendingNotice && (
              <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Form &amp; ticket selection validated! Participant submission, registration ID generation, and confirmation email will be wired in Module 8.
                </span>
              </div>
            )}

            {availability.isOpen && (
              <DynamicRegistrationForm
                fields={formFields}
                accentColor={config.theme.primaryColor}
                surfaceColor={config.theme.surfaceColor}
                onSubmit={handleRegistrationSubmit}
              />
            )}
          </div>
        }
      />
    </div>
  );
}
