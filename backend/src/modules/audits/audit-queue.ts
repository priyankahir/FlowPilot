import { getAgenda } from "../../jobs/agenda.js";
import { getEntitlements } from "../subscriptions/entitlement.service.js";
import type { AuditRunDocument } from "./audit-run.model.js";

export const RUN_AUDIT_JOB = "run-audit";
export type RunAuditData = { runId: string; attempt: number };

/** Queues the next attempt of a run. Queuing the same attempt again changes nothing. */
export async function queueRun(run: AuditRunDocument): Promise<void> {
  const [agenda, { plan }] = await Promise.all([
    getAgenda(),
    getEntitlements(run.userId.toString()),
  ]);
  const data: RunAuditData = { runId: run.id, attempt: run.attempts + 1 };
  await agenda
    .create(RUN_AUDIT_JOB, data)
    .unique({ "data.runId": data.runId, "data.attempt": data.attempt })
    .priority(plan.hasPriorityProcessing ? "high" : "normal")
    .schedule(run.dueAt)
    .save();
}
