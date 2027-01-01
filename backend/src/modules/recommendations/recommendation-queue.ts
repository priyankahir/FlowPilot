import { getAgenda } from "../../jobs/agenda.js";
import { logger } from "../../config/logger.js";
import { getEntitlements } from "../subscriptions/entitlement.service.js";
import type { RecommendationSetDocument } from "./recommendation.model.js";

export const GENERATE_JOB = "generate-recommendations";
export type GenerateData = { setId: string; attempt: number };

/**
 * Queues the next attempt. Queuing the same attempt again changes nothing. If it does
 * not work, recoverRecommendations() finds the stored work and queues it later.
 */
export async function queueRecommendations(
  set: RecommendationSetDocument,
): Promise<void> {
  try {
    const [agenda, { plan }] = await Promise.all([
      getAgenda(),
      getEntitlements(set.userId.toString()),
    ]);
    const data: GenerateData = { setId: set.id, attempt: set.attempts + 1 };
    await agenda
      .create(GENERATE_JOB, data)
      .unique({ "data.setId": data.setId, "data.attempt": data.attempt })
      .priority(plan.hasPriorityProcessing ? "high" : "normal")
      .schedule(set.dueAt)
      .save();
  } catch (error) {
    logger.error(
      { err: error, setId: set.id },
      "Could not queue the recommendations",
    );
  }
}
