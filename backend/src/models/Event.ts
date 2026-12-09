import mongoose, { Schema, Document, Model, Types } from "mongoose";
import { DynamicFormField, LandingConfig } from "../types/event";

export type EventMode = "OFFLINE" | "ONLINE";
export type EventStatus = "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";

export interface IEvent extends Document {
  organizationId: Types.ObjectId;
  slug: string;
  name: string;
  description: string;
  category: string;
  date: Date;
  startTime: string;
  endTime: string;
  mode: EventMode;
  venue: string;
  organizerName: string;
  organizerDetails: string;
  contactEmail: string;
  contactPhone: string;
  bannerUrl?: string;
  logoUrl?: string;
  status: EventStatus;
  isTakenDown: boolean;
  takenDownReason?: string;
  maxCapacity?: number | null;
  totalRegistered: number;
  registrationStart?: Date | null;
  registrationEnd?: Date | null;
  landingConfig: LandingConfig;
  formFields: DynamicFormField[];
  createdAt: Date;
  updatedAt: Date;
}

const EventSchema = new Schema<IEvent>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    mode: { type: String, enum: ["OFFLINE", "ONLINE"], default: "OFFLINE" },
    venue: { type: String, required: true },
    organizerName: { type: String, required: true },
    organizerDetails: { type: String, required: true },
    contactEmail: { type: String, required: true },
    contactPhone: { type: String, required: true },
    bannerUrl: { type: String, default: "" },
    logoUrl: { type: String, default: "" },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "CLOSED", "CANCELLED"],
      default: "DRAFT",
    },
    isTakenDown: { type: Boolean, default: false },
    takenDownReason: { type: String, default: "" },
    maxCapacity: { type: Number, default: null },
    totalRegistered: { type: Number, default: 0, min: 0 },
    registrationStart: { type: Date, default: null },
    registrationEnd: { type: Date, default: null },
    landingConfig: { type: Schema.Types.Mixed, required: true },
    formFields: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

export const Event: Model<IEvent> =
  mongoose.models.Event || mongoose.model<IEvent>("Event", EventSchema);
