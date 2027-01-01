import mongoose, { Schema, type Types } from "mongoose";

/** Events that were handled. The unique index makes a repeated delivery harmless. */
export type WebhookEventRecord = {
  provider: string;
  eventId: string;
  type: string;
  /** Of payments. */
  gatewayOrderId?: string;
  /** Of changes to a subscription. */
  userId?: Types.ObjectId;
};

const webhookEventSchema = new Schema<WebhookEventRecord>(
  {
    provider: { type: String, required: true },
    eventId: { type: String, required: true },
    type: { type: String, required: true },
    gatewayOrderId: String,
    userId: Schema.Types.ObjectId,
  },
  { timestamps: true },
);

webhookEventSchema.index({ provider: 1, eventId: 1 }, { unique: true });

export const WebhookEventModel = mongoose.model<WebhookEventRecord>(
  "WebhookEvent",
  webhookEventSchema,
);
