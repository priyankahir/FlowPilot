import mongoose, { Schema, type Types } from "mongoose";
import { PAID_PLAN_IDS, type PaidPlanId } from "./plans.js";

/**
 * A paid plan. It is active until currentPeriodEnd, and no separate status is
 * stored that could disagree with that date. Users without one are on Free.
 */
export type Subscription = {
  userId: Types.ObjectId;
  plan: PaidPlanId;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
};

const subscriptionSchema = new Schema<Subscription>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    plan: { type: String, enum: PAID_PLAN_IDS, required: true },
    currentPeriodStart: { type: Date, required: true },
    currentPeriodEnd: { type: Date, required: true },
  },
  { timestamps: true },
);

export const SubscriptionModel = mongoose.model<Subscription>(
  "Subscription",
  subscriptionSchema,
);
