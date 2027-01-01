import mongoose from "mongoose";
import { logger } from "../../config/logger.js";
import {
  findWebsite,
  saveLatestScore,
} from "../websites/website-schedule.service.js";
import { queueRun } from "./audit-queue.js";
import { AuditReportModel } from "./audit-report.model.js";
import { type AuditRunDocument, AuditRunModel } from "./audit-run.model.js";
import { AuditError } from "./engine/audit-error.js";
import { type CrawledSite, crawlSite } from "./engine/crawl.js";
import { SCORING_VERSION, scoreSite } from "./engine/score-site.js";

export const MAX_ATTEMPTS = 3;
const MINUTE_MS = 60_000;
const MAX_JITTER_MS = 30_000;

/** About 1 minute, then 4. The random part keeps failed runs from returning all at once. */
const getRetryDelay = (attempts: number): number =>
  4 ** (attempts - 1) * MINUTE_MS + Math.random() * MAX_JITTER_MS;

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

/** The report, the run and the website change together or not at all. */
async function saveReport(
  run: AuditRunDocument,
  site: CrawledSite,
): Promise<void> {
  const score = scoreSite(site);
  const finishedAt = new Date();

  await mongoose.connection.transaction(async (session) => {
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
    if (matchedCount === 0) return;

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
          })),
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
  });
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
    await saveReport(run, await crawlSite(website.url));
  } catch (error) {
    if (error instanceof AuditError) {
      await failAttempt(run, error.message, error.isTemporary);
      return;
    }
    logger.error({ err: error, runId }, "Audit run failed unexpectedly");
    await failAttempt(run, "Something went wrong on our side.", true);
  }
}
