import { logger } from "./config/logger.js";
import { connectDatabase, disconnectDatabase } from "./database/connection.js";
import { getAgenda } from "./jobs/agenda.js";
import { defineAuditJobs } from "./jobs/audit.jobs.js";
import { defineRecommendationJobs } from "./jobs/recommendation.jobs.js";

/** The rest of a run that takes longer is recovered by the next worker. */
const SHUTDOWN_TIMEOUT_MS = 25_000;

/** Works on the job queue, apart from the API, so a slow website cannot slow down requests. */
async function start(): Promise<void> {
  await connectDatabase();
  const agenda = await getAgenda();
  await defineAuditJobs(agenda);
  await defineRecommendationJobs(agenda);
  await agenda.start();
  logger.info("Worker is waiting for jobs");

  let shuttingDown = false;
  const shutdown = (reason: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ reason }, "Shutting down after the current jobs");
    void agenda
      .drain(SHUTDOWN_TIMEOUT_MS)
      .then(disconnectDatabase)
      .catch((error: unknown) => {
        logger.error({ err: error }, "Shutdown failed");
        process.exitCode = 1;
      })
      .finally(() => process.exit());
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((error: unknown) => {
  logger.fatal({ err: error }, "Worker startup failed");
  process.exit(1);
});
