import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IRegistration extends Document {
  registrationCode: string;
  eventId: Types.ObjectId;
  ticketCategoryId: Types.ObjectId;
  participantName: string;
  participantEmail: string;
  participantPhone: string;
  responses: Record<string, string | string[] | number | boolean>;
  createdAt: Date;
  updatedAt: Date;
}

const RegistrationSchema = new Schema<IRegistration>(
  {
    registrationCode: { type: String, required: true, unique: true },
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    ticketCategoryId: {
      type: Schema.Types.ObjectId,
      ref: "TicketCategory",
      required: true,
      index: true,
    },
    participantName: { type: String, required: true, trim: true },
    participantEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    participantPhone: { type: String, required: true, trim: true },
    responses: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

export const Registration: Model<IRegistration> =
  mongoose.models.Registration ||
  mongoose.model<IRegistration>("Registration", RegistrationSchema);
