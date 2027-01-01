import mongoose, { type HydratedDocument, Schema, type Types } from "mongoose";

export const RECOMMENDATION_CATEGORIES = [
  "seo",
  "performance",
  "accessibility",
  "content",
] as const;
export const PRIORITIES = ["high", "medium", "low"] as const;
/** Minutes, hours or days of work. */
export const EFFORTS = ["small", "medium", "large"] as const;
export const FIX_KINDS = [
  "title",
  "meta-description",
  "main-heading",
  "image-alt",
  "structured-data",
  "robots-txt",
  "html",
] as const;

/** A finished text or piece of code for one page. */
export type Fix = {
  page: string;
  kind: (typeof FIX_KINDS)[number];
  /** What the page has now, from the audit and not from the AI. */
  before?: string;
  after: string;
};

export type Recommendation = {
  title: string;
  category: (typeof RECOMMENDATION_CATEGORIES)[number];
  priority: (typeof PRIORITIES)[number];
  effort: (typeof EFFORTS)[number];
  problem: string;
  explanation: string;
  suggestedImprovement: string;
  steps: string[];
  expectedBenefit: string;
  affectedPage: string;
  /** The checks of the audit that this work solves. */
  checks: string[];
  fixes: Fix[];
};

export type RecommendationItem = Recommendation & {
  _id: Types.ObjectId;
  /** Set by the owner. */
  isDone: boolean;
};

export const RECOMMENDATION_STATUSES = [
  "pending",
  "processing",
  "completed",
  "failed",
] as const;

/**
 * The AI work for one report. It has a state of its own, so a problem with the AI
 * never turns a successful audit into a failed one.
 */
export type RecommendationSet = {
  auditRunId: Types.ObjectId;
  websiteId: Types.ObjectId;
  userId: Types.ObjectId;
  status: (typeof RECOMMENDATION_STATUSES)[number];
  /** When the next attempt may start. */
  dueAt: Date;
  /** Also tells a worker whether the work still belongs to it. */
  attempts: number;
  startedAt?: Date;
  /** Why the last attempt failed, in words for the owner. */
  failureReason?: string;
  /** How often the owner asked for another version. */
  rewrites: number;
  /** What to do first and why, in a few sentences. */
  summary?: string;
  /** Stay until a new version has replaced them. */
  items: RecommendationItem[];
  /** The same for two reports with the same problems. */
  problemsHash?: string;
  provider?: string;
  modelName?: string;
  inputTokens?: number;
  outputTokens?: number;
};

export type RecommendationSetDocument = HydratedDocument<RecommendationSet>;

const text = { type: String, required: true };
const oneOf = (values: readonly string[]) => ({
  type: String,
  enum: values,
  required: true,
});

const itemSchema = new Schema<RecommendationItem>({
  title: text,
  category: oneOf(RECOMMENDATION_CATEGORIES),
  priority: oneOf(PRIORITIES),
  effort: { type: String, enum: EFFORTS, default: "medium" },
  problem: text,
  explanation: text,
  suggestedImprovement: text,
  steps: [String],
  expectedBenefit: text,
  affectedPage: text,
  checks: [String],
  fixes: [
    new Schema<Fix>(
      { page: text, kind: oneOf(FIX_KINDS), before: String, after: text },
      { _id: false },
    ),
  ],
  isDone: { type: Boolean, default: false },
});

const recommendationSetSchema = new Schema<RecommendationSet>(
  {
    // One set for each report, so nothing is generated and paid for twice.
    auditRunId: {
      type: Schema.Types.ObjectId,
      ref: "AuditRun",
      required: true,
      unique: true,
    },
    websiteId: { type: Schema.Types.ObjectId, ref: "Website", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: RECOMMENDATION_STATUSES,
      default: "pending",
    },
    dueAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    startedAt: Date,
    failureReason: String,
    rewrites: { type: Number, default: 0 },
    summary: String,
    items: [itemSchema],
    problemsHash: String,
    provider: String,
    modelName: String,
    inputTokens: Number,
    outputTokens: Number,
  },
  { timestamps: true },
);

recommendationSetSchema.index({ status: 1, dueAt: 1 });
recommendationSetSchema.index({ websiteId: 1, problemsHash: 1 });

export const RecommendationSetModel = mongoose.model<RecommendationSet>(
  "RecommendationSet",
  recommendationSetSchema,
  "aiRecommendations",
);
