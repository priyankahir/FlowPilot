import mongoose, { Schema } from "mongoose";

/** Events that were handled. The unique index makes a repeated delivery harmless. */
export type WebhookEventRecord = {
  provider: string;
  eventId: string;
  type: string;
  gatewayOrderId: string;
};

const webhookEventSchema = new Schema<WebhookEventRecord>(
  {
    provider: { type: String, required: true },
    eventId: { type: String, required: true },
    type: { type: String, required: true },
    gatewayOrderId: { type: String, required: true },
  },
  { timestamps: true },
);

webhookEventSchema.index({ provider: 1, eventId: 1 }, { unique: true });

export const WebhookEventModel = mongoose.model<WebhookEventRecord>(
  "WebhookEvent",
  webhookEventSchema,
);
