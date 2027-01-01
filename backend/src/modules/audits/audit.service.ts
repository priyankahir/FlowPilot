import type { Types } from "mongoose";
import { logger } from "../../config/logger.js";
import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { type Page, type PageQuery, toPage } from "../../utils/pagination.js";
import { getEntitlements } from "../subscriptions/entitlement.service.js";
import { applyPlanLimits } from "../websites/website-limits.service.js";
import type { WebsiteDocument } from "../websites/website.model.js";
import { getOwnWebsite } from "../websites/website-schedule.service.js";
import { type AuditReport, AuditReportModel } from "./audit-report.model.js";
import {
  ACTIVE_STATUSES,
  type AuditRun,
  type AuditRunDocument,
  AuditRunModel,
} from "./audit-run.model.js";
import { getNextAllowedAt, startRun } from "./start-run.js";

export type PublicRun = Pick<
  AuditRun,
  "trigger" | "status" | "attempts" | "createdAt"
> & {
  id: string;
  websiteId: string;
  overallScore: number | null;
  failureReason: string | null;
  finishedAt: Date | null;
  /** Set while a failed attempt waits for the next one. */
  retryAt: Date | null;
};

export type PublicReport = Pick<
  AuditReport,
  | "overallScore"
  | "categoryScores"
  | "checks"
  | "issues"
  | "pages"
  | "scoringVersion"
>;

/** Reports from before the AI recommendations have no summaries. */
export type DetailedReport = PublicReport &
  Partial<Pick<AuditReport, "pageSummaries">>;

export type AuditDetails = PublicRun & {
  website: { id: string; name: string; url: string };
  /** Null until the run is completed. */
  report: PublicReport | null;
};

export const toPublicRun = (run: AuditRunDocument): PublicRun => ({
  id: run.id,
  websiteId: run.websiteId.toString(),
  trigger: run.trigger,
  status: run.status,
  attempts: run.attempts,
  overallScore: run.overallScore ?? null,
  failureReason: run.failureReason ?? null,
  createdAt: run.createdAt,
  finishedAt: run.finishedAt ?? null,
  retryAt: run.status === "pending" && run.attempts > 0 ? run.dueAt : null,
});

const auditRunning = () =>
  new AppError(
    409,
    ErrorCode.AUDIT_RUNNING,
    "An audit of this website is already on its way",
  );

async function assertCanStart(website: WebsiteDocument): Promise<void> {
  if (website.status === "paused") {
    throw new AppError(
      409,
      ErrorCode.WEBSITE_PAUSED,
      "Resume this website before you audit it",
    );
  }
  const active = { websiteId: website._id, status: { $in: ACTIVE_STATUSES } };
  if (await AuditRunModel.exists(active)) throw auditRunning();
}

/** Audits now, whatever the interval of the plan is. */
export async function startManualAudit(
  website: WebsiteDocument,
): Promise<PublicRun> {
  await assertCanStart(website);
  const run = await startRun(website, "manual");
  if (!run) throw auditRunning();
  logger.info({ runId: run.id, websiteId: website.id }, "Audit requested");
  return toPublicRun(run);
}

/** Audits now instead of at the next planned time. The interval of the plan still counts. */
export async function requestAudit(
  userId: string,
  websiteId: string,
): Promise<PublicRun> {
  await applyPlanLimits(userId);
  const website = await getOwnWebsite(userId, websiteId);

  const { plan } = await getEntitlements(userId);
  const nextAllowedAt = await getNextAllowedAt(websiteId, plan);
  if (nextAllowedAt > new Date()) {
    // A pause or a running audit is the better explanation.
    await assertCanStart(website);
    throw new AppError(
      429,
      ErrorCode.AUDIT_TOO_SOON,
      "This website was audited a short time ago. Your plan sets how soon it can be audited again.",
    );
  }
  return startManualAudit(website);
}

export async function listAudits(
  userId: string,
  websiteId: string,
  query: PageQuery,
): Promise<Page<PublicRun>> {
  await getOwnWebsite(userId, websiteId);
  const [runs, total] = await Promise.all([
    AuditRunModel.find({ websiteId })
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize),
    AuditRunModel.countDocuments({ websiteId }),
  ]);
  return toPage(runs.map(toPublicRun), total, query);
}

export async function getOwnRun(
  userId: string,
  auditId: string,
): Promise<AuditRunDocument> {
  const run = await AuditRunModel.findOne({ _id: auditId, userId });
  if (!run) throw new AppError(404, ErrorCode.NOT_FOUND, "Audit not found");
  return run;
}

const PUBLIC_FIELDS =
  "-_id overallScore categoryScores checks issues pages scoringVersion";

/** Null until the run is completed. */
const findReport = (auditRunId: Types.ObjectId) =>
  AuditReportModel.findOne({ auditRunId })
    .select(PUBLIC_FIELDS)
    .lean<PublicReport>();

/** With what the pages are about. Not for the browser. */
export const findDetailedReport = (
  auditRunId: Types.ObjectId,
): Promise<DetailedReport | null> =>
  AuditReportModel.findOne({ auditRunId })
    .select(`${PUBLIC_FIELDS} pageSummaries`)
    .lean<DetailedReport>()
    .exec();

export async function getAudit(
  userId: string,
  auditId: string,
): Promise<AuditDetails> {
  const run = await getOwnRun(userId, auditId);
  const [website, report] = await Promise.all([
    getOwnWebsite(userId, run.websiteId),
    findReport(run._id),
  ]);
  return {
    ...toPublicRun(run),
    website: { id: website.id, name: website.name, url: website.url },
    report,
  };
}
