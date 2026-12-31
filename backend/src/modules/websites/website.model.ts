import mongoose, { type HydratedDocument, Schema, type Types } from "mongoose";
import { PLAN_IDS, type PlanId } from "../subscriptions/plans.js";

/** In minutes. Which of them a user may choose depends on the plan. */
export const AUDIT_INTERVALS = [15, 60, 360, 1440, 10_080] as const;

export const WEBSITE_STATUSES = ["active", "paused"] as const;
export type WebsiteStatus = (typeof WEBSITE_STATUSES)[number];

export type Website = {
  userId: Types.ObjectId;
  name: string;
  url: string;
  /** The address without protocol and "www", so a website is added only once. */
  urlKey: string;
  status: WebsiteStatus;
  /** The plan whose limit paused the website. Missing when the user paused it. */
  pausedByPlan?: PlanId;
  auditIntervalMinutes: number;
  createdAt: Date;
};

export type WebsiteDocument = HydratedDocument<Website>;

const websiteSchema = new Schema<Website>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    url: { type: String, required: true },
    urlKey: { type: String, required: true },
    status: { type: String, enum: WEBSITE_STATUSES, default: "active" },
    pausedByPlan: { type: String, enum: PLAN_IDS },
    auditIntervalMinutes: {
      type: Number,
      enum: AUDIT_INTERVALS,
      required: true,
    },
  },
  { timestamps: true },
);

websiteSchema.index({ userId: 1, urlKey: 1 }, { unique: true });
websiteSchema.index({ userId: 1, createdAt: -1 });

export const WebsiteModel = mongoose.model<Website>("Website", websiteSchema);
