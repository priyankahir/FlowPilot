import mongoose, { type HydratedDocument, Schema, type Types } from "mongoose";
import { PLAN_IDS, type PlanId } from "../subscriptions/plans.js";

export const AUDIT_INTERVALS = [15, 60, 360, 1440, 10_080] as const;

export const WEBSITE_STATUSES = ["active", "paused"] as const;
type WebsiteStatus = (typeof WEBSITE_STATUSES)[number];

export type Website = {
  userId: Types.ObjectId;
  name: string;
  url: string;
  urlKey: string;
  status: WebsiteStatus;
  /** The plan whose limit paused the website. Missing when the user paused it. */
  pausedByPlan?: PlanId;
  auditIntervalMinutes: number;
  nextAuditAt: Date;
  latestScore?: number;
  lastAuditedAt?: Date;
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
    nextAuditAt: { type: Date, default: () => new Date() },
    latestScore: { type: Number, min: 0, max: 100 },
    lastAuditedAt: Date,
  },
  { timestamps: true },
);

websiteSchema.index({ userId: 1, urlKey: 1 }, { unique: true });
websiteSchema.index({ userId: 1, createdAt: -1 });
websiteSchema.index({ createdAt: -1 });
websiteSchema.index({ status: 1, nextAuditAt: 1 });

export const WebsiteModel = mongoose.model<Website>("Website", websiteSchema);
