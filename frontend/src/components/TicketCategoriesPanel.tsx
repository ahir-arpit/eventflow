import { AlertCircle, CheckCircle2, Clock, Ticket } from "lucide-react";
import type { EventAvailability } from "@/types/event";

interface TicketCategoriesPanelProps {
  availability: EventAvailability;
  registrationStart?: string | null;
  registrationEnd?: string | null;
  selectedCategoryId?: string;
  onSelectCategory?: (categoryId: string) => void;
  accentColor?: string;
  surfaceColor?: string;
  previewMode?: boolean;
}

function formatShortDate(iso?: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function TicketCategoriesPanel({
  availability,
  registrationStart,
  registrationEnd,
  selectedCategoryId,
  onSelectCategory,
  accentColor = "#4f46e5",
  surfaceColor = "#ffffff",
  previewMode = false,
}: TicketCategoriesPanelProps) {
  const windowClosed =
    availability.reason === "ENDED" ||
    availability.reason === "NOT_STARTED" ||
    availability.reason === "SOLD_OUT" ||
    availability.reason === "CLOSED" ||
    availability.reason === "CANCELLED" ||
    availability.reason === "NO_TICKETS";

  return (
    <div
      className="rounded-2xl border border-black/10 p-6 shadow-sm sm:p-7"
      style={{ backgroundColor: surfaceColor }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight sm:text-xl">
            <Ticket className="h-5 w-5" style={{ color: accentColor }} />
            Select Ticket Category
          </h2>
          <p className="mt-0.5 text-xs opacity-70 sm:text-sm">
            All tickets are free. Choose an available pass below.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            availability.totalRemainingSeats > 0
              ? "bg-emerald-50 text-emerald-700"
              : "bg-rose-50 text-rose-700"
          }`}
        >
          {availability.totalRemainingSeats > 0 ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {availability.totalRemainingSeats} seat
              {availability.totalRemainingSeats === 1 ? "" : "s"} remaining
            </>
          ) : (
            <>
              <AlertCircle className="h-3.5 w-3.5" />
              0 seats remaining
            </>
          )}
        </span>
      </div>

      {(registrationStart || registrationEnd) && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs opacity-75">
          <Clock className="h-3.5 w-3.5" />
          <span>
            Registration window:{" "}
            {registrationStart ? formatShortDate(registrationStart) : "Immediate"}{" "}
            –{" "}
            {registrationEnd ? formatShortDate(registrationEnd) : "Until event"}
          </span>
        </div>
      )}

      {windowClosed && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{availability.message}</span>
        </div>
      )}

      {previewMode && availability.reason === "NOT_PUBLISHED" && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
          Draft event preview — registration opens once you publish this event.
        </div>
      )}

      {availability.categories.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-black/15 p-6 text-center text-sm opacity-65">
          No ticket categories configured yet.
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          {availability.categories.map((cat) => {
            const isSelected = selectedCategoryId === cat.id;
            const selectable =
              Boolean(onSelectCategory) &&
              cat.isAvailable &&
              (availability.isOpen ||
                (previewMode && availability.reason === "NOT_PUBLISHED"));

            return (
              <label
                key={cat.id}
                className={`flex items-center justify-between gap-4 rounded-xl border p-4 transition-all ${
                  selectable ? "cursor-pointer" : "cursor-not-allowed opacity-65"
                } ${
                  isSelected
                    ? "ring-2 ring-offset-1"
                    : "border-black/10 hover:border-black/25"
                }`}
                style={
                  isSelected
                    ? {
                        borderColor: accentColor,
                        boxShadow: `0 0 0 1px ${accentColor}`,
                      }
                    : undefined
                }
              >
                <div className="flex min-w-0 items-start gap-3">
                  {onSelectCategory && (
                    <input
                      type="radio"
                      name="ticketCategory"
                      value={cat.id}
                      checked={isSelected}
                      disabled={!selectable}
                      onChange={() => onSelectCategory(cat.id)}
                      className="mt-1 h-4 w-4 accent-indigo-600"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{cat.name}</span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Free
                      </span>
                    </div>
                    {cat.description && (
                      <p className="mt-0.5 text-xs opacity-75">{cat.description}</p>
                    )}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      cat.remainingSeats > 0
                        ? "bg-slate-100 text-slate-800"
                        : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {cat.remainingSeats > 0
                      ? `${cat.remainingSeats} left`
                      : "Sold Out"}
                  </span>
                </div>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
