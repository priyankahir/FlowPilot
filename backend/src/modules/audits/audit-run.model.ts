import mongoose, { type HydratedDocument, Schema, type Types } from "mongoose";

export const RUN_STATUSES = [
  "pending",
  "processing",
  "completed",
  "failed",
] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];
export const ACTIVE_STATUSES: RunStatus[] = ["pending", "processing"];

export const RUN_TRIGGERS = ["scheduled", "manual"] as const;
export type RunTrigger = (typeof RUN_TRIGGERS)[number];

/** One audit of a website, from the request to its result. */
export type AuditRun = {
  userId: Types.ObjectId;
  websiteId: Types.ObjectId;
  trigger: RunTrigger;
  status: RunStatus;
  /** The place in the schedule that this run takes. Missing for manual runs. */
  scheduledFor?: Date;
  /** When the next attempt may start. */
  dueAt: Date;
  /** Also tells a worker whether the run still belongs to it. */
  attempts: number;
  startedAt?: Date;
  finishedAt?: Date;
  /** Why the last attempt failed, in words for the owner. */
  failureReason?: string;
  overallScore?: number;
  createdAt: Date;
};

export type AuditRunDocument = HydratedDocument<AuditRun>;

const auditRunSchema = new Schema<AuditRun>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    websiteId: { type: Schema.Types.ObjectId, ref: "Website", required: true },
    trigger: { type: String, enum: RUN_TRIGGERS, required: true },
    status: { type: String, enum: RUN_STATUSES, default: "pending" },
    scheduledFor: Date,
    dueAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    startedAt: Date,
    finishedAt: Date,
    failureReason: String,
    overallScore: { type: Number, min: 0, max: 100 },
  },
  { timestamps: true },
);

// A website has one active run at a time.
auditRunSchema.index(
  { websiteId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ACTIVE_STATUSES } },
  },
);
// A place in the schedule is used once, even if two workers see it.
auditRunSchema.index(
  { websiteId: 1, scheduledFor: 1 },
  {
    unique: true,
    partialFilterExpression: { scheduledFor: { $exists: true } },
  },
);
auditRunSchema.index({ websiteId: 1, createdAt: -1 });
auditRunSchema.index({ createdAt: -1 });
auditRunSchema.index({ status: 1, dueAt: 1 });
auditRunSchema.index({ status: 1, createdAt: -1 });

export const AuditRunModel = mongoose.model<AuditRun>(
  "AuditRun",
  auditRunSchema,
);
