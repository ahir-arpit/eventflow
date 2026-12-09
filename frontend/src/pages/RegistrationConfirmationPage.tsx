import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
} from "lucide-react";
import { EventTicketPass } from "@/components/EventTicketPass";
import { apiRequest } from "@/lib/api";
import type { RegistrationConfirmationData } from "@/pages/PublicEventPage";

export function RegistrationConfirmationPage() {
  const { slug, code } = useParams<{ slug: string; code: string }>();
  const location = useLocation();
  const initialState = (location.state as RegistrationConfirmationData | null) || null;

  const [data, setData] = useState<RegistrationConfirmationData | null>(initialState);
  const [loading, setLoading] = useState(!initialState);
  const [error, setError] = useState("");

  const loadConfirmation = useCallback(async () => {
    if (!slug || !code) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest<RegistrationConfirmationData>(
        `/api/public/events/${encodeURIComponent(slug)}/registrations/${encodeURIComponent(code)}`
      );
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load registration confirmation."
      );
    } finally {
      setLoading(false);
    }
  }, [slug, code]);

  useEffect(() => {
    if (!initialState) {
      void loadConfirmation();
    }
  }, [initialState, loadConfirmation]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-600" />
        <span className="text-sm font-medium">Loading confirmation...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Confirmation Not Found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {error || "No registration matches this confirmation code."}
          </p>
          <Link
            to={slug ? `/event/${slug}` : "/"}
            className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Event Page
          </Link>
        </div>
      </div>
    );
  }

  const { registration, event, emailStatus } = data;
  const responseEntries = Object.entries(registration.responses || {});

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm sm:p-8 print:hidden">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            Registration Confirmed!
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Thank you for registering for{" "}
            <span className="font-semibold text-slate-900">{event.name}</span>.
          </p>

          <div className="mt-5 inline-flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 px-6 py-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Registration ID
            </span>
            <span className="mt-0.5 font-mono text-lg font-bold text-indigo-700">
              {registration.registrationCode}
            </span>
          </div>

          {registration.participantEmail && emailStatus && (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <div className="flex items-center justify-center gap-2">
                <Mail className="h-4 w-4 text-indigo-600" />
                <span>
                  {emailStatus.sent
                    ? emailStatus.sandbox
                      ? `Sandbox mode (no SMTP configured in backend/.env): confirmation email for ${registration.participantEmail} was captured in Ethereal test inbox.`
                      : `A confirmation email has been sent to ${registration.participantEmail}.`
                    : `Registered with ${registration.participantEmail}. Email could not be sent${
                        emailStatus.error ? ` (${emailStatus.error})` : ""
                      }.`}
                </span>
              </div>
              {emailStatus.previewUrl && (
                <a
                  href={emailStatus.previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                >
                  View Sandbox Email Preview
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Downloadable Digital Ticket with QR Code */}
        <EventTicketPass registration={registration} event={event} />

        {/* Submitted Form Details */}
        {responseEntries.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm print:hidden">
            <h2 className="text-base font-semibold text-slate-900">
              Submitted Details
            </h2>
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              {responseEntries.map(([label, val]) => (
                <div
                  key={label}
                  className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:gap-4"
                >
                  <dt className="font-medium text-slate-500">{label}</dt>
                  <dd className="text-slate-900 sm:text-right">
                    {Array.isArray(val)
                      ? val.length > 0
                        ? val.join(", ")
                        : "—"
                      : String(val) || "—"}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <div className="text-center print:hidden">
          <Link
            to={`/event/${event.slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Event Page
          </Link>
        </div>
      </div>
    </div>
  );
}
