import mongoose from "mongoose";
import { logger } from "../../config/logger.js";
import { getRetryDelay } from "../../utils/retryDelay.js";
import { queueRecommendations } from "../recommendations/recommendation-queue.js";
import {
  createRecommendations,
  getAvailability,
} from "../recommendations/start-recommendations.js";
import {
  findWebsite,
  saveLatestScore,
} from "../websites/website-schedule.service.js";
import { queueRun } from "./audit-queue.js";
import { AuditReportModel } from "./audit-report.model.js";
import { type AuditRunDocument, AuditRunModel } from "./audit-run.model.js";
import { AuditError } from "./engine/audit-error.js";
import { crawlIsolated } from "./engine/crawl-isolated.js";
import type { CrawledSite } from "./engine/crawl.js";
import { SCORING_VERSION, scoreSite } from "./engine/score-site.js";

export const MAX_ATTEMPTS = 3;

/** Only one worker gets the run, and only once for each attempt. */
const claimRun = (runId: string, attempt: number) =>
  AuditRunModel.findOneAndUpdate(
    { _id: runId, status: "pending", attempts: attempt - 1 },
    {
      $set: { status: "processing", startedAt: new Date() },
      $inc: { attempts: 1 },
    },
    { returnDocument: "after" },
  );

/** Matches as long as no one else has taken the run over, or deleted it. */
const stillOwned = (run: AuditRunDocument) => ({
  _id: run._id,
  status: "processing" as const,
  attempts: run.attempts,
});

/**
 * The report, the run, the website and the request for recommendations are stored
 * together or not at all.
 */
async function saveReport(
  run: AuditRunDocument,
  site: CrawledSite,
): Promise<void> {
  const score = scoreSite(site);
  const finishedAt = new Date();
  const wantsRecommendations =
    score.issues.length > 0 &&
    (await getAvailability(run.userId.toString())) === "available";

  const recommendations = await mongoose.connection.transaction(
    async (session) => {
      const { matchedCount } = await AuditRunModel.updateOne(
        stillOwned(run),
        {
          $set: {
            status: "completed",
            finishedAt,
            overallScore: score.overallScore,
          },
          $unset: { failureReason: 1 },
        },
        { session },
      );
      if (matchedCount === 0) return undefined;

      await AuditReportModel.create(
        [
          {
            ...score,
            auditRunId: run._id,
            websiteId: run.websiteId,
            userId: run.userId,
            scoringVersion: SCORING_VERSION,
            pages: site.pages.map(({ content, ...page }) => ({
              ...page,
              title: content?.title,
              description: content?.description,
            })),
            pageSummaries: site.pages.flatMap(({ url, content }) =>
              content ? [{ url, ...content.summary }] : [],
            ),
          },
        ],
        { session },
      );
      await saveLatestScore(
        run.websiteId,
        score.overallScore,
        finishedAt,
        session,
      );
      return wantsRecommendations
        ? createRecommendations(run, session)
        : undefined;
    },
  );
  if (recommendations) await queueRecommendations(recommendations);
}

/** Queues another attempt if that can help, or ends the run. */
export async function failAttempt(
  run: AuditRunDocument,
  failureReason: string,
  isTemporary: boolean,
): Promise<void> {
  const canRetry = isTemporary && run.attempts < MAX_ATTEMPTS;
  const now = Date.now();
  const updated = await AuditRunModel.findOneAndUpdate(
    stillOwned(run),
    canRetry
      ? {
          status: "pending",
          failureReason,
          dueAt: new Date(now + getRetryDelay(run.attempts)),
        }
      : { status: "failed", failureReason, finishedAt: new Date(now) },
    { returnDocument: "after" },
  );
  if (updated?.status === "pending") await queueRun(updated);
}

/** Performs one attempt. Calling it again for the same attempt does nothing. */
export async function executeRun(
  runId: string,
  attempt: number,
): Promise<void> {
  const run = await claimRun(runId, attempt);
  if (!run) return;
  const website = await findWebsite(run.websiteId);
  if (!website) return;

  try {
    await saveReport(run, await crawlIsolated(website.url));
  } catch (error) {
    if (error instanceof AuditError) {
      await failAttempt(run, error.message, error.isTemporary);
      return;
    }
    logger.error({ err: error, runId }, "Audit run failed unexpectedly");
    await failAttempt(run, "Something went wrong on our side.", true);
  }
}
