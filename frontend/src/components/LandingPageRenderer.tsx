import type { ReactNode } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  User,
  Video,
} from "lucide-react";
import { resolveAssetUrl } from "@/lib/api";
import type { EventDetail, LandingConfig, LandingSection } from "@/types/event";

interface LandingPageRendererProps {
  event: Pick<
    EventDetail,
    | "name"
    | "category"
    | "date"
    | "startTime"
    | "endTime"
    | "mode"
    | "venue"
    | "logoUrl"
    | "organizerName"
    | "status"
  >;
  config: LandingConfig;
  registrationSlot?: ReactNode;
  compact?: boolean;
}

const FONT_CLASS: Record<LandingConfig["theme"]["fontFamily"], string> = {
  sans: "font-sans",
  serif: "font-serif",
  mono: "font-mono",
};

function renderSectionBody(
  section: LandingSection,
  theme: LandingConfig["theme"]
) {
  switch (section.type) {
    case "about":
    case "venue":
      return (
        <p className="whitespace-pre-line text-sm leading-relaxed opacity-85 sm:text-base">
          {section.content || "Details will be updated soon."}
        </p>
      );

    case "schedule": {
      const items = section.items || [];
      if (items.length === 0) {
        return <p className="text-sm opacity-60">No schedule items added yet.</p>;
      }
      return (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="flex flex-col gap-2 rounded-xl border border-black/10 p-4 sm:flex-row sm:items-start sm:gap-5"
            >
              <span
                className="inline-flex shrink-0 items-center rounded-lg px-2.5 py-1 text-xs font-semibold text-white"
                style={{ backgroundColor: theme.primaryColor }}
              >
                {item.time || "TBA"}
              </span>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold sm:text-base">{item.title}</h4>
                {item.description && (
                  <p className="mt-1 text-xs leading-relaxed opacity-75 sm:text-sm">
                    {item.description}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    }

    case "speakers": {
      const speakers = section.speakers || [];
      if (speakers.length === 0) {
        return <p className="text-sm opacity-60">No speakers added yet.</p>;
      }
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          {speakers.map((sp, idx) => (
            <div
              key={idx}
              className="flex items-start gap-4 rounded-xl border border-black/10 p-4"
            >
              {sp.imageUrl ? (
                <img
                  src={resolveAssetUrl(sp.imageUrl)}
                  alt={sp.name}
                  className="h-14 w-14 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  <User className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0">
                <h4 className="truncate text-sm font-semibold sm:text-base">
                  {sp.name}
                </h4>
                <p
                  className="text-xs font-medium"
                  style={{ color: theme.primaryColor }}
                >
                  {sp.role}
                </p>
                {sp.bio && (
                  <p className="mt-1.5 text-xs leading-relaxed opacity-75">
                    {sp.bio}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    }

    case "sponsors": {
      const sponsors = section.sponsors || [];
      if (sponsors.length === 0) {
        return <p className="text-sm opacity-60">No sponsors added yet.</p>;
      }
      return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sponsors.map((sp, idx) => (
            <div
              key={idx}
              className="flex flex-col items-center justify-center rounded-xl border border-black/10 p-5 text-center"
            >
              {sp.logoUrl ? (
                <img
                  src={resolveAssetUrl(sp.logoUrl)}
                  alt={sp.name}
                  className="mb-3 h-14 max-w-[140px] object-contain"
                />
              ) : (
                <div
                  className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  {sp.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <p className="text-sm font-semibold">{sp.name}</p>
              {sp.tier && (
                <span className="mt-1 rounded-full border border-black/10 px-2.5 py-0.5 text-[11px] opacity-75">
                  {sp.tier}
                </span>
              )}
            </div>
          ))}
        </div>
      );
    }

    case "faqs": {
      const faqs = section.faqs || [];
      if (faqs.length === 0) {
        return <p className="text-sm opacity-60">No FAQs added yet.</p>;
      }
      return (
        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div key={idx} className="rounded-xl border border-black/10 p-4">
              <h4 className="flex items-start gap-2 text-sm font-semibold sm:text-base">
                <HelpCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ color: theme.primaryColor }}
                />
                <span>{faq.question}</span>
              </h4>
              <p className="mt-1.5 pl-6 text-xs leading-relaxed opacity-80 sm:text-sm">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      );
    }

    case "contact":
      return (
        <div className="space-y-3 text-sm">
          {section.contactNote && (
            <p className="opacity-85">{section.contactNote}</p>
          )}
          <div className="flex flex-wrap gap-6 pt-1">
            {section.contactEmail && (
              <span className="inline-flex items-center gap-2 font-medium">
                <Mail className="h-4 w-4" style={{ color: theme.primaryColor }} />
                {section.contactEmail}
              </span>
            )}
            {section.contactPhone && (
              <span className="inline-flex items-center gap-2 font-medium">
                <Phone className="h-4 w-4" style={{ color: theme.primaryColor }} />
                {section.contactPhone}
              </span>
            )}
          </div>
        </div>
      );

    default:
      return null;
  }
}

export function LandingPageRenderer({
  event,
  config,
  registrationSlot,
  compact = false,
}: LandingPageRendererProps) {
  const { hero, theme, sections } = config;
  const visibleSections = sections.filter((s) => s.enabled);

  return (
    <div
      className={`min-h-full w-full ${FONT_CLASS[theme.fontFamily]}`}
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
      }}
    >
      {/* Hero Banner & Heading */}
      <div className="relative overflow-hidden">
        {hero.bannerUrl ? (
          <div className={compact ? "h-48 w-full" : "h-64 w-full sm:h-80"}>
            <img
              src={resolveAssetUrl(hero.bannerUrl)}
              alt={hero.heading}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div
            className={compact ? "h-28 w-full" : "h-36 w-full sm:h-44"}
            style={{
              background: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.primaryColor}cc)`,
            }}
          />
        )}
      </div>

      <div
        className={`mx-auto max-w-4xl px-4 pb-14 sm:px-6 ${
          compact ? "-mt-10" : "-mt-14"
        }`}
      >
        {/* Hero Card */}
        <div
          className="relative rounded-2xl border border-black/10 p-6 shadow-md sm:p-8"
          style={{ backgroundColor: theme.surfaceColor }}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {event.logoUrl && (
              <img
                src={resolveAssetUrl(event.logoUrl)}
                alt={`${event.name} logo`}
                className="h-16 w-16 shrink-0 rounded-2xl border border-black/10 bg-white object-cover shadow-sm"
              />
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center rounded-full px-3 py-0.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  {event.category}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-black/10 px-3 py-0.5 text-xs font-medium opacity-80">
                  Organized by {event.organizerName}
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">
                {hero.heading || event.name}
              </h1>

              {hero.subheading && (
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed opacity-85 sm:text-base">
                  {hero.subheading}
                </p>
              )}

              {hero.highlights && hero.highlights.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {hero.highlights.map((hl, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 px-2.5 py-1 text-xs font-medium"
                    >
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: theme.primaryColor }}
                      />
                      {hl}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Key Event Info Bar */}
          <div className="mt-6 grid gap-3 border-t border-black/10 pt-5 text-xs sm:grid-cols-3 sm:text-sm">
            <div className="flex items-center gap-2">
              <Calendar
                className="h-4 w-4 shrink-0"
                style={{ color: theme.primaryColor }}
              />
              <span>
                {new Date(event.date).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  timeZone: "UTC",
                })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock
                className="h-4 w-4 shrink-0"
                style={{ color: theme.primaryColor }}
              />
              <span>
                {event.startTime} – {event.endTime}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {event.mode === "ONLINE" ? (
                <Video
                  className="h-4 w-4 shrink-0"
                  style={{ color: theme.primaryColor }}
                />
              ) : (
                <MapPin
                  className="h-4 w-4 shrink-0"
                  style={{ color: theme.primaryColor }}
                />
              )}
              <span className="truncate">{event.venue}</span>
            </div>
          </div>
        </div>

        {/* Ordered Custom Sections */}
        <div className="mt-6 space-y-6">
          {visibleSections.length === 0 ? (
            <div
              className="rounded-2xl border border-dashed border-black/15 p-8 text-center text-sm opacity-65"
              style={{ backgroundColor: theme.surfaceColor }}
            >
              <Sparkles className="mx-auto mb-2 h-6 w-6 opacity-60" />
              No sections enabled yet. Add or enable sections in the builder.
            </div>
          ) : (
            visibleSections.map((section) => (
              <section
                key={section.id}
                className="rounded-2xl border border-black/10 p-6 shadow-sm sm:p-7"
                style={{ backgroundColor: theme.surfaceColor }}
              >
                <h2 className="mb-4 text-lg font-bold tracking-tight sm:text-xl">
                  {section.title}
                </h2>
                {renderSectionBody(section, theme)}
              </section>
            ))
          )}
        </div>

        {/* Optional Registration Section (used in Public View) */}
        {registrationSlot && <div className="mt-6">{registrationSlot}</div>}
      </div>
    </div>
  );
}
