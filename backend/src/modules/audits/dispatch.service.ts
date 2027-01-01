import { logger } from "../../config/logger.js";
import { getEntitlements } from "../subscriptions/entitlement.service.js";
import { isActiveUser } from "../users/user.service.js";
import { applyPlanLimits } from "../websites/website-limits.service.js";
import type { WebsiteDocument } from "../websites/website.model.js";
import {
  findDueWebsites,
  findWebsite,
  planNextAudit,
} from "../websites/website-schedule.service.js";
import { queueRun } from "./audit-queue.js";
import { AuditRunModel } from "./audit-run.model.js";
import { failAttempt } from "./execute-run.js";
import { getNextAllowedAt, startRun } from "./start-run.js";

const BATCH_SIZE = 200;
/** Longer than an audit can take, so a run this old has lost its worker. */
export const STUCK_AFTER_MS = 5 * 60_000;

async function dispatchWebsite({
  id: websiteId,
  userId: owner,
  auditIntervalMinutes,
}: WebsiteDocument) {
  const userId = owner.toString();
  if (!(await isActiveUser(userId))) {
    // Asked again after one interval, in case the account is active by then.
    await planNextAudit(
      websiteId,
      new Date(Date.now() + auditIntervalMinutes * 60_000),
    );
    return;
  }
  await applyPlanLimits(userId);
  // Read after the limits, which may have paused it or changed its interval.
  const website = await findWebsite(websiteId);
  if (website?.status !== "active") return;

  const { plan } = await getEntitlements(userId);
  const nextAllowedAt = await getNextAllowedAt(websiteId, plan);
  if (nextAllowedAt > new Date()) {
    await planNextAudit(websiteId, nextAllowedAt);
    return;
  }
  await startRun(website, "scheduled");
}

/** Starts the audits whose time has come, the longest waiting first. */
export async function dispatchDueAudits(limit = BATCH_SIZE): Promise<void> {
  for (const website of await findDueWebsites(limit)) {
    try {
      await dispatchWebsite(website);
    } catch (error) {
      // One website must not hold up the others. It is still due a minute later.
      logger.error({ err: error, websiteId: website.id }, "Dispatch failed");
    }
  }
}

/** Brings back runs whose worker stopped, and runs that never reached the queue. */
export async function recoverRuns(): Promise<void> {
  const stuckSince = new Date(Date.now() - STUCK_AFTER_MS);

  const abandoned = await AuditRunModel.find({
    status: "processing",
    startedAt: { $lt: stuckSince },
  }).limit(BATCH_SIZE);
  for (const run of abandoned) {
    logger.warn({ runId: run.id }, "Audit run lost its worker");
    await failAttempt(run, "The audit was interrupted.", true);
  }

  const unqueued = await AuditRunModel.find({
    status: "pending",
    dueAt: { $lt: stuckSince },
  }).limit(BATCH_SIZE);
  for (const run of unqueued) await queueRun(run);
}
