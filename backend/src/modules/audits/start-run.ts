import { logger } from "../../config/logger.js";
import { isDuplicateKeyError } from "../../database/isDuplicateKeyError.js";
import type { Plan } from "../subscriptions/plans.js";
import type { WebsiteDocument } from "../websites/website.model.js";
import { planNextAudit } from "../websites/website-schedule.service.js";
import { queueRun } from "./audit-queue.js";
import {
  type AuditRunDocument,
  AuditRunModel,
  type RunTrigger,
} from "./audit-run.model.js";

const MINUTE_MS = 60_000;
/** A failed audit gives its owner nothing, so the wait after it is short. */
const WAIT_AFTER_FAILURE_MS = 5 * MINUTE_MS;

/** When the plan allows the next audit of a website. In the past if it does now. */
export async function getNextAllowedAt(
  websiteId: string,
  plan: Plan,
): Promise<Date> {
  const last = await AuditRunModel.findOne({ websiteId }).sort({
    createdAt: -1,
  });
  if (!last) return new Date(0);
  const wait =
    last.status === "failed"
      ? WAIT_AFTER_FAILURE_MS
      : plan.minAuditIntervalMinutes * MINUTE_MS;
  return new Date(last.createdAt.getTime() + wait);
}

/**
 * Creates and queues a run, and moves the next scheduled audit one interval ahead.
 * Returns nothing if the website already has an active run or the place in the
 * schedule is taken: unique indexes decide, so this also holds between workers.
 */
export async function startRun(
  website: WebsiteDocument,
  trigger: RunTrigger,
): Promise<AuditRunDocument | undefined> {
  const now = new Date();
  let run: AuditRunDocument | undefined;
  try {
    run = await AuditRunModel.create({
      userId: website.userId,
      websiteId: website._id,
      trigger,
      dueAt: now,
      ...(trigger === "scheduled" && { scheduledFor: website.nextAuditAt }),
    });
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
  }

  try {
    if (run) await queueRun(run);
  } catch (error) {
    // The run is stored, so the dispatcher finds it and queues it again.
    logger.error({ err: error, runId: run?.id }, "Could not queue the audit");
  }

  await planNextAudit(
    website._id,
    new Date(now.getTime() + website.auditIntervalMinutes * MINUTE_MS),
  );
  return run;
}
