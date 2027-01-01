import type { Agenda } from "agenda";
import {
  generateRecommendations,
  recoverRecommendations,
  STUCK_AFTER_MS,
} from "../modules/recommendations/generate.js";
import {
  GENERATE_JOB,
  type GenerateData,
} from "../modules/recommendations/recommendation-queue.js";

const RECOVER_JOB = "recover-recommendations";
/** Low, because free AI plans allow only a few requests per minute. */
const CONCURRENCY = 2;

export async function defineRecommendationJobs(agenda: Agenda): Promise<void> {
  agenda.define<GenerateData>(
    GENERATE_JOB,
    async ({ attrs: { data } }) =>
      generateRecommendations(data.setId, data.attempt),
    {
      concurrency: CONCURRENCY,
      lockLimit: CONCURRENCY,
      lockLifetime: STUCK_AFTER_MS,
    },
  );
  agenda.define(RECOVER_JOB, recoverRecommendations, {
    concurrency: 1,
    lockLifetime: STUCK_AFTER_MS,
  });
  await agenda.every("5 minutes", RECOVER_JOB);
}
