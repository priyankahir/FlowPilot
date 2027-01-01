import type { Agenda, Job } from "agenda";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import {
  RUN_AUDIT_JOB,
  type RunAuditData,
} from "../modules/audits/audit-queue.js";
import {
  dispatchDueAudits,
  recoverRuns,
  STUCK_AFTER_MS,
} from "../modules/audits/dispatch.service.js";
import { executeRun } from "../modules/audits/execute-run.js";

const DISPATCH_JOB = "dispatch-due-audits";

export async function defineAuditJobs(agenda: Agenda): Promise<void> {
  agenda.define(
    DISPATCH_JOB,
    async () => {
      await recoverRuns();
      await dispatchDueAudits();
    },
    { concurrency: 1, lockLifetime: STUCK_AFTER_MS },
  );

  agenda.define<RunAuditData>(
    RUN_AUDIT_JOB,
    async ({ attrs: { data } }) => executeRun(data.runId, data.attempt),
    {
      concurrency: env.AUDIT_CONCURRENCY,
      // Takes no more jobs than it can start, so the next one is chosen by priority.
      lockLimit: env.AUDIT_CONCURRENCY,
      lockLifetime: STUCK_AFTER_MS,
    },
  );

  agenda.on("fail", (error: Error, job: Job) => {
    logger.error({ err: error, job: job.attrs.name }, "Job failed");
  });

  await agenda.every("1 minute", DISPATCH_JOB);
}
