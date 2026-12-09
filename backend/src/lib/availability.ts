import type { IEvent } from "../models/Event";
import type { ITicketCategory } from "../models/TicketCategory";

export type AvailabilityReason =
  | "OPEN"
  | "NOT_PUBLISHED"
  | "CLOSED"
  | "CANCELLED"
  | "NOT_STARTED"
  | "ENDED"
  | "NO_TICKETS"
  | "SOLD_OUT";

export interface CategoryAvailability {
  id: string;
  name: string;
  description: string;
  quantity: number;
  registeredCount: number;
  remainingSeats: number;
  isAvailable: boolean;
}

export interface EventAvailability {
  isOpen: boolean;
  reason: AvailabilityReason;
  message: string;
  totalRemainingSeats: number;
  categories: CategoryAvailability[];
}

export function computeEventAvailability(
  event: Pick<
    IEvent,
    | "status"
    | "maxCapacity"
    | "totalRegistered"
    | "registrationStart"
    | "registrationEnd"
  >,
  categories: Array<
    Pick<ITicketCategory, "_id" | "name" | "description" | "quantity" | "registeredCount">
  >,
  now: Date = new Date()
): EventAvailability {
  const eventCapRemaining =
    event.maxCapacity != null
      ? Math.max(0, event.maxCapacity - (event.totalRegistered || 0))
      : null;

  const categoryList: CategoryAvailability[] = categories.map((cat) => {
    const catRemaining = Math.max(0, cat.quantity - (cat.registeredCount || 0));
    const effectiveRemaining =
      eventCapRemaining !== null
        ? Math.min(catRemaining, eventCapRemaining)
        : catRemaining;

    return {
      id: String(cat._id),
      name: cat.name,
      description: cat.description || "",
      quantity: cat.quantity,
      registeredCount: cat.registeredCount || 0,
      remainingSeats: effectiveRemaining,
      isAvailable: effectiveRemaining > 0,
    };
  });

  const sumCatRemaining = categoryList.reduce(
    (sum, cat) => sum + Math.max(0, cat.quantity - cat.registeredCount),
    0
  );
  const totalRemainingSeats =
    eventCapRemaining !== null
      ? Math.min(eventCapRemaining, sumCatRemaining)
      : sumCatRemaining;

  let reason: AvailabilityReason = "OPEN";
  let message = "Registrations are open.";

  if (event.status === "CANCELLED") {
    reason = "CANCELLED";
    message = "This event has been cancelled.";
  } else if (event.status === "CLOSED") {
    reason = "CLOSED";
    message = "Registrations have been closed by the organizer.";
  } else if (event.registrationStart && now < new Date(event.registrationStart)) {
    reason = "NOT_STARTED";
    const formattedStart = new Date(event.registrationStart).toLocaleDateString(
      undefined,
      { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }
    );
    message = `Registration opens on ${formattedStart}.`;
  } else if (event.registrationEnd && now > new Date(event.registrationEnd)) {
    reason = "ENDED";
    message = "Registration deadline has passed.";
  } else if (categoryList.length === 0) {
    reason = "NO_TICKETS";
    message = "No ticket categories have been configured yet.";
  } else if (totalRemainingSeats <= 0) {
    reason = "SOLD_OUT";
    message = "All seats are filled. Registrations are closed.";
  } else if (event.status === "DRAFT") {
    reason = "NOT_PUBLISHED";
    message = "This event is not published yet.";
  }

  return {
    isOpen: reason === "OPEN",
    reason,
    message,
    totalRemainingSeats,
    categories: categoryList,
  };
}
