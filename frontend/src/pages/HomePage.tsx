import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Globe,
  Layers,
  Layout,
  Mail,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest, resolveAssetUrl } from "@/lib/api";

interface LivePublicEvent {
  _id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: "OFFLINE" | "ONLINE";
  venue: string;
  organizerName: string;
  bannerUrl: string;
  logoUrl: string;
  isOpen: boolean;
  availabilityReason: string;
  totalRemainingSeats: number;
  totalRegistered: number;
  maxCapacity: number | null;
}

function formatUtcEventDate(dateStr: string): string {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

const CORE_FEATURES = [
  {
    icon: Layout,
    accent: "from-indigo-500 to-violet-600",
    bgTint: "bg-indigo-50 text-indigo-600 ring-indigo-100",
    title: "No-Code Page Builder",
    desc: "Customize hero banners, headings, theme presets, fonts, and reorderable sections with instant live preview.",
  },
  {
    icon: Users,
    accent: "from-sky-500 to-indigo-600",
    bgTint: "bg-sky-50 text-sky-600 ring-sky-100",
    title: "Dynamic Forms",
    desc: "Build custom participant registration schemas with text, dropdown, radio, checkbox, and built-in validation.",
  },
  {
    icon: Ticket,
    accent: "from-violet-500 to-purple-600",
    bgTint: "bg-violet-50 text-violet-600 ring-violet-100",
    title: "Ticket Categories",
    desc: "Create free ticket passes, enforce per-tier and total capacity limits, and set automatic registration cutoffs.",
  },
  {
    icon: Calendar,
    accent: "from-emerald-500 to-teal-600",
    bgTint: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    title: "Dashboard & CSV Export",
    desc: "Monitor live registrations, search and filter attendees by tier or date, and export clean CSV reports anytime.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Organization sign-up & isolated dashboard",
    desc: "Register your organizer profile with branding logo and manage every event from one workspace.",
  },
  {
    step: "02",
    title: "Step-by-step event creation & media upload",
    desc: "Configure date, mode, venue, organizer details, custom slug, banner, and logo in 3 guided steps.",
  },
  {
    step: "03",
    title: "Visual landing page builder & preview",
    desc: "Arrange About, Schedule, Speakers, FAQ, Contact, and custom sections before publishing live.",
  },
  {
    step: "04",
    title: "Dynamic registration form & validation",
    desc: "Capture the exact attendee details you require with unified client and server validation.",
  },
  {
    step: "05",
    title: "Free ticket categories & seat tracking",
    desc: "Atomic seat locking prevents overbooking across General, Student, VIP, or custom pass tiers.",
  },
  {
    step: "06",
    title: "Public link, email confirmations & CSV export",
    desc: "Share your live /event/slug page, deliver REG-YYYY confirmation emails, and export registrations.",
  },
];

export function HomePage() {
  const { organization, loading } = useAuth();
  const [liveEvents, setLiveEvents] = useState<LivePublicEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState("");

  const loadLiveEvents = useCallback(async () => {
    setEventsLoading(true);
    setEventsError("");
    try {
      const res = await apiRequest<{ events: LivePublicEvent[] }>("/api/public/events");
      setLiveEvents(res.events || []);
    } catch (err) {
      setEventsError(
        err instanceof Error ? err.message : "Failed to load live events."
      );
    } finally {
      setEventsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLiveEvents();
  }, [loadLiveEvents]);

  const featuredEventPath = liveEvents[0]?.slug
    ? `/event/${liveEvents[0].slug}`
    : "/event/techfest-2027";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="group flex items-center">
            <img
              src="/images/eventflow-logo-light.png"
              alt="EventFlow"
              className="h-11 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.03]"
            />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#live-events" className="transition-colors hover:text-indigo-600">
              Live Events
            </a>
            <a href="#features" className="transition-colors hover:text-indigo-600">
              Features
            </a>
            <a href="#showcase" className="transition-colors hover:text-indigo-600">
              Public Experience
            </a>
            <a href="#workflow" className="transition-colors hover:text-indigo-600">
              Workflow
            </a>
            <Link
              to={featuredEventPath}
              className="inline-flex items-center gap-1 text-indigo-600 transition-colors hover:text-indigo-700"
            >
              Book Event
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {loading ? (
              <div className="h-9 w-28 animate-pulse rounded-lg bg-slate-200/70" />
            ) : organization ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition-all hover:brightness-110"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition-all hover:brightness-110"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section with 3D Visual Stage */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-white via-slate-50/90 to-slate-50">
        <div className="bg-grid-slate pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_85%)]" />
        <div className="pointer-events-none absolute -top-28 right-1/4 h-96 w-96 rounded-full bg-indigo-200/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/5 h-80 w-80 rounded-full bg-violet-200/30 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:py-20">
          {/* Hero Copy */}
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/90 px-3.5 py-1 text-xs font-semibold text-indigo-700 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-indigo-600" />
              Free Event Management &amp; Registration
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:leading-[1.1]">
              Build, publish, and manage{" "}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 bg-clip-text text-transparent">
                event registrations
              </span>{" "}
              in minutes
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Sign up as an organization, design custom event landing pages without
              code, configure dynamic registration forms and ticket capacities, and
              track every attendee from your dashboard.
            </p>

            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <Link
                to={organization ? "/dashboard" : "/signup"}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-500/30"
              >
                {organization
                  ? "Open Organization Dashboard"
                  : "Create Organization Account"}
                <ArrowRight className="h-4 w-4" />
              </Link>

              {!organization && (
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-xs transition-all hover:-translate-y-0.5 hover:border-slate-400 hover:bg-slate-50"
                >
                  Organization Login
                </Link>
              )}
            </div>

            {/* Platform Capability Pills */}
            <div className="mt-8 grid grid-cols-2 gap-3 border-t border-slate-200/80 pt-6 sm:grid-cols-3">
              {[
                { label: "3-Step Setup", sub: "Guided event wizard" },
                { label: "Atomic Seats", sub: "Zero overbooking" },
                { label: "Instant Export", sub: "Filter & download CSV" },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-sm font-bold text-slate-900">{stat.label}</p>
                  <p className="text-xs text-slate-500">{stat.sub}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 3D Isometric Hero Stage */}
          <div className="perspective-stage relative lg:col-span-6">
            <div className="tilt-3d-frame relative overflow-hidden rounded-3xl border border-white/80 bg-white/70 p-2.5 shadow-[0_30px_70px_-20px_rgba(79,70,229,0.28)] ring-1 ring-slate-200/80 backdrop-blur-md">
              <div className="overflow-hidden rounded-2xl bg-slate-100">
                <img
                  src="/images/hero-3d.jpg"
                  alt="EventFlow 3D event ticket passes, calendar scheduling, and registration modules"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>

            {/* Floating 3D Glass Badge: Top Left */}
            <div className="animate-float-slow pointer-events-none absolute -top-4 left-2 hidden rounded-2xl border border-white/90 bg-white/90 px-4 py-2.5 shadow-xl shadow-slate-900/10 ring-1 ring-slate-200/70 backdrop-blur-md sm:flex sm:items-center sm:gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                <Globe className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  Live Public Link
                </p>
                <p className="text-xs font-bold text-slate-900">
                  /event/techfest-2027
                </p>
              </div>
            </div>

            {/* Floating 3D Glass Badge: Bottom Right */}
            <div className="animate-float-reverse pointer-events-none absolute -bottom-5 right-2 hidden rounded-2xl border border-white/90 bg-white/95 px-4 py-3 shadow-xl shadow-indigo-950/15 ring-1 ring-slate-200/80 backdrop-blur-md sm:block">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-white">
                  <Ticket className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-bold text-slate-900">
                  Ticket Categories Ready
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                {["General", "Student", "VIP"].map((tier) => (
                  <span
                    key={tier}
                    className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-100"
                  >
                    {tier}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Events Banner Showcase */}
      <section id="live-events" className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 sm:pt-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              Live Events
            </span>
            <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Explore live &amp; upcoming events
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
              Click any live event banner to view full schedule details and book your
              free pass immediately.
            </p>
          </div>
          {!eventsLoading && liveEvents.length > 0 && (
            <span className="inline-flex w-fit items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {liveEvents.length} {liveEvents.length === 1 ? "event live" : "events live"}
            </span>
          )}
        </div>

        {eventsLoading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="aspect-[16/9] animate-pulse bg-slate-200" />
                <div className="space-y-3 p-5">
                  <div className="h-5 w-2/3 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-9 w-full animate-pulse rounded-xl bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        ) : eventsError ? (
          <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
            <span>{eventsError}</span>
            <button
              type="button"
              onClick={() => void loadLiveEvents()}
              className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : liveEvents.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Calendar className="mx-auto h-9 w-9 text-slate-400" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              No live events published right now
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Sign in as an organization to publish your first event banner here.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {liveEvents.map((ev) => {
              const resolvedBanner = resolveAssetUrl(ev.bannerUrl);
              const resolvedLogo = resolveAssetUrl(ev.logoUrl);
              const statusBadge = ev.isOpen
                ? {
                    label: "Booking Open",
                    className: "bg-emerald-500 text-white shadow-sm",
                  }
                : ev.availabilityReason === "SOLD_OUT"
                  ? {
                      label: "Sold Out",
                      className: "bg-rose-600 text-white shadow-sm",
                    }
                  : ev.availabilityReason === "NOT_STARTED"
                    ? {
                        label: "Opening Soon",
                        className: "bg-amber-500 text-white shadow-sm",
                      }
                    : {
                        label: "Registration Closed",
                        className: "bg-slate-800 text-white shadow-sm",
                      };

              return (
                <Link
                  key={ev._id}
                  to={`/event/${ev.slug}`}
                  className="card-3d-hover group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm"
                >
                  {/* Event Banner */}
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
                    {resolvedBanner ? (
                      <img
                        src={resolvedBanner}
                        alt={`${ev.name} event banner`}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-indigo-600 via-violet-600 to-slate-900 p-5 text-white">
                        <span className="w-fit rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider backdrop-blur-sm">
                          {ev.category}
                        </span>
                        <div>
                          <p className="line-clamp-1 text-xl font-extrabold tracking-tight">
                            {ev.name}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-indigo-100">
                            {ev.venue}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />

                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusBadge.className}`}
                      >
                        {statusBadge.label}
                      </span>
                      <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-800 backdrop-blur-sm">
                        {ev.mode === "ONLINE" ? "Online" : "In-Person"}
                      </span>
                    </div>

                    {resolvedLogo && (
                      <img
                        src={resolvedLogo}
                        alt={`${ev.name} logo`}
                        className="absolute bottom-3 left-3 h-10 w-10 rounded-xl border-2 border-white bg-white object-cover shadow-md"
                      />
                    )}
                  </div>

                  {/* Card Details & Booking CTA */}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                        {ev.category}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {ev.isOpen
                          ? `${ev.totalRemainingSeats} seats left`
                          : `${ev.totalRegistered} registered`}
                      </span>
                    </div>

                    <h3 className="mt-2.5 line-clamp-1 text-lg font-bold text-slate-900 transition-colors group-hover:text-indigo-600">
                      {ev.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {ev.description}
                    </p>

                    <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                        <span>{formatUtcEventDate(ev.date)}</span>
                        <span className="text-slate-300">·</span>
                        <Clock className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                        <span>
                          {ev.startTime} – {ev.endTime}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                        <span className="truncate">{ev.venue}</span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between rounded-xl bg-indigo-50/80 px-3.5 py-2.5 text-xs font-semibold text-indigo-700 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                      <span>View Details &amp; Book Ticket</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Core Capabilities Section */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
            Platform Capabilities
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Everything needed from event draft to attendee check-in
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Built cleanly for organizers who want full control over branding, forms,
            and capacity without juggling spreadsheets.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CORE_FEATURES.map((item) => (
            <div
              key={item.title}
              className="card-3d-hover group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm"
            >
              <div
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${item.accent} opacity-80 transition-opacity group-hover:opacity-100`}
              />
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${item.bgTint} shadow-xs transition-transform duration-300 group-hover:scale-110`}
              >
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-base font-bold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Public Experience Visual Showcase */}
      <section id="showcase" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20">
        <div className="grid items-center gap-8 overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <div className="perspective-stage relative">
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 shadow-xl shadow-slate-900/10">
                <img
                  src="/images/event-auditorium.jpg"
                  alt="Modern tech conference auditorium hosted on EventFlow"
                  className="aspect-[16/10] w-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 sm:absolute sm:bottom-3 sm:left-3 sm:mt-0">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900/85 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                  <Layers className="h-3.5 w-3.5 text-indigo-300" />
                  In-Person &amp; Online Events
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur-md">
                  <Mail className="h-3.5 w-3.5 text-emerald-600" />
                  Confirmation Emails
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              Public Event Experience
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Publish a branded event page participants actually enjoy using
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Every published event receives its own clean public URL with live seat
              availability, responsive registration form validation, and unique{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-indigo-700">
                REG-YYYY
              </code>{" "}
              confirmation codes.
            </p>

            <div className="mt-6 space-y-3">
              {[
                {
                  icon: ShieldCheck,
                  text: "Server-validated forms & atomic seat reservation",
                },
                {
                  icon: Mail,
                  text: "Automatic confirmation email via SMTP or sandbox preview",
                },
                {
                  icon: Download,
                  text: "One-click participant CSV export from your event console",
                },
              ].map((row) => (
                <div
                  key={row.text}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-700"
                >
                  <row.icon className="h-4 w-4 shrink-0 text-indigo-600" />
                  <span>{row.text}</span>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to={featuredEventPath}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
              >
                Explore Sample Event Page
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Dark 3D End-to-End Event Workflow Section */}
      <section id="workflow" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-slate-950 px-6 py-12 text-white shadow-2xl sm:px-10 sm:py-16">
          <div className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-indigo-600/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-violet-600/20 blur-3xl" />

          <div className="relative grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
                End-to-End Event Workflow
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Six connected steps from organizer signup to live check-in
              </h2>

              <div className="mt-8 grid gap-3.5 sm:grid-cols-2">
                {WORKFLOW_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition-colors hover:border-indigo-400/40 hover:bg-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold tracking-wider text-indigo-300">
                        STEP {item.step}
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="perspective-stage lg:col-span-5">
              <div className="tilt-3d-frame overflow-hidden rounded-2xl border border-white/15 bg-slate-900/70 p-2 shadow-2xl shadow-black/50">
                <img
                  src="/images/workflow-3d.jpg"
                  alt="3D modular event registration and ticket architecture"
                  className="aspect-[4/3] w-full rounded-xl object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Card */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-indigo-200/80 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 p-8 text-white shadow-xl shadow-indigo-500/20 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to launch your next event?
            </h2>
            <p className="mt-2 max-w-xl text-sm text-indigo-100 sm:text-base">
              Create your free organization account, build your landing page, and
              start accepting participant registrations today.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link
              to={organization ? "/dashboard" : "/signup"}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-md transition-transform hover:-translate-y-0.5"
            >
              {organization ? "Open Dashboard" : "Get Started Free"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!organization && (
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-xl border border-white/35 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                Log in
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/images/eventflow-logo-light.png"
              alt="EventFlow"
              className="h-8 w-auto object-contain"
            />
            <span className="font-medium text-slate-600">
              Event Management &amp; Registration Platform
            </span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/signup" className="hover:text-slate-900">
              Organization Signup
            </Link>
            <Link to="/login" className="hover:text-slate-900">
              Organization Login
            </Link>
            <Link to={featuredEventPath} className="hover:text-slate-900">
              Live Event
            </Link>
            <Link
              to="/admin/login"
              className="font-semibold text-slate-700 hover:text-indigo-600"
            >
              Platform Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
