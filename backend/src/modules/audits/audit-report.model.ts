import mongoose, { type HydratedDocument, Schema, type Types } from "mongoose";
import { CATEGORIES, SEVERITIES } from "./engine/checks.js";
import type { PageSummary } from "./engine/parse-page.js";
import type { SiteScore } from "./engine/score-site.js";

export type ReportPage = {
  url: string;
  /** Missing if the page did not answer. */
  status?: number;
  responseTimeMs?: number;
  sizeBytes?: number;
  title?: string;
  description?: string;
};

/** What an audit found. Written once and never changed. */
export type AuditReport = SiteScore & {
  auditRunId: Types.ObjectId;
  websiteId: Types.ObjectId;
  userId: Types.ObjectId;
  pages: ReportPage[];
  /** Read by the AI and not part of the public report. */
  pageSummaries: (PageSummary & { url: string })[];
  scoringVersion: number;
  createdAt: Date;
};

export type AuditReportDocument = HydratedDocument<AuditReport>;

const score = { type: Number, required: true, min: 0, max: 100 };
const category = { type: String, enum: CATEGORIES, required: true };
const text = { type: String, required: true };
const embedded = { _id: false };

const auditReportSchema = new Schema<AuditReport>(
  {
    auditRunId: {
      type: Schema.Types.ObjectId,
      ref: "AuditRun",
      required: true,
      unique: true,
    },
    websiteId: { type: Schema.Types.ObjectId, ref: "Website", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    overallScore: score,
    categoryScores: [new Schema({ category, score }, embedded)],
    checks: [
      new Schema({ id: text, category, weight: Number, score }, embedded),
    ],
    issues: [
      new Schema(
        {
          check: text,
          category,
          severity: { type: String, enum: SEVERITIES, required: true },
          title: text,
          description: text,
          recommendation: text,
          url: text,
        },
        embedded,
      ),
    ],
    pages: [
      new Schema(
        {
          url: text,
          status: Number,
          responseTimeMs: Number,
          sizeBytes: Number,
          title: String,
          description: String,
        },
        // "id" is a field of a check above, so virtual ids are switched off there and here.
        embedded,
      ),
    ],
    pageSummaries: [
      new Schema(
        {
          url: text,
          language: String,
          headings: [new Schema({ level: Number, text: String }, embedded)],
          text: String,
          imagesWithoutAlt: [String],
        },
        embedded,
      ),
    ],
    scoringVersion: { type: Number, required: true },
  },
  { timestamps: true },
);

auditReportSchema.index({ websiteId: 1, createdAt: -1 });

export const AuditReportModel = mongoose.model<AuditReport>(
  "AuditReport",
  auditReportSchema,
);
