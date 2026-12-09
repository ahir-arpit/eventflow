import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ITicketCategory extends Document {
  eventId: Types.ObjectId;
  name: string;
  description?: string;
  quantity: number;
  registeredCount: number;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const TicketCategorySchema = new Schema<ITicketCategory>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    quantity: { type: Number, required: true, min: 1 },
    registeredCount: { type: Number, default: 0, min: 0 },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const TicketCategory: Model<ITicketCategory> =
  mongoose.models.TicketCategory ||
  mongoose.model<ITicketCategory>("TicketCategory", TicketCategorySchema);
