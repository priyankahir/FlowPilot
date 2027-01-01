import mongoose, { type HydratedDocument, Schema, type Types } from "mongoose";
import { PAID_PLAN_IDS, type PaidPlanId } from "../subscriptions/plans.js";

/** Created orders can still be paid. Starting another one cancels them. */
export const PAYMENT_STATUSES = ["created", "paid", "cancelled"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export type Payment = {
  userId: Types.ObjectId;
  plan: PaidPlanId;
  /** In minor units. Fixed here, so later price changes do not affect it. */
  amount: number;
  currency: string;
  status: PaymentStatus;
  gatewayOrderId: string;
  gatewayPaymentId?: string;
  paidAt?: Date;
  createdAt: Date;
};

export type PaymentDocument = HydratedDocument<Payment>;

const paymentSchema = new Schema<Payment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    plan: { type: String, enum: PAID_PLAN_IDS, required: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true },
    status: { type: String, enum: PAYMENT_STATUSES, default: "created" },
    gatewayOrderId: { type: String, required: true, unique: true },
    gatewayPaymentId: String,
    paidAt: Date,
  },
  { timestamps: true },
);

paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ createdAt: -1 });
paymentSchema.index({ status: 1, paidAt: -1 });
// One open order per user, so an old cheaper order cannot be paid later.
paymentSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { status: "created" } },
);
paymentSchema.index(
  { gatewayPaymentId: 1 },
  {
    unique: true,
    partialFilterExpression: { gatewayPaymentId: { $exists: true } },
  },
);

export const PaymentModel = mongoose.model<Payment>("Payment", paymentSchema);
