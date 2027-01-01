import mongoose, { type HydratedDocument, Schema, type Types } from "mongoose";

export const RECOMMENDATION_CATEGORIES = [
  "seo",
  "performance",
  "accessibility",
  "content",
] as const;
export const PRIORITIES = ["high", "medium", "low"] as const;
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

export type Fix = {
  page: string;
  kind: (typeof FIX_KINDS)[number];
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
  checks: string[];
  fixes: Fix[];
};

export type RecommendationItem = Recommendation & {
  _id: Types.ObjectId;
  isDone: boolean;
};

const RECOMMENDATION_STATUSES = [
  "pending",
  "processing",
  "completed",
  "failed",
] as const;

export type RecommendationSet = {
  auditRunId: Types.ObjectId;
  websiteId: Types.ObjectId;
  userId: Types.ObjectId;
  status: (typeof RECOMMENDATION_STATUSES)[number];
  dueAt: Date;
  attempts: number;
  startedAt?: Date;
  failureReason?: string;
  rewrites: number;
  summary?: string;
  items: RecommendationItem[];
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
