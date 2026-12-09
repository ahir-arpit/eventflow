import crypto from "crypto";
import { Event } from "../models/Event";

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || "event";
}

export async function generateUniqueEventSlug(
  name: string,
  excludeEventId?: string
): Promise<string> {
  const base = slugify(name);
  let candidate = base;
  let counter = 2;

  while (true) {
    const existing = await Event.findOne({ slug: candidate }).select("_id").lean();
    if (!existing || (excludeEventId && String(existing._id) === excludeEventId)) {
      return candidate;
    }
    if (counter <= 10) {
      candidate = `${base}-${counter}`;
      counter += 1;
    } else {
      candidate = `${base}-${crypto.randomBytes(2).toString("hex")}`;
    }
  }
}
