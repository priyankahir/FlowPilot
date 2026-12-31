import { createServer } from "node:http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { connectDatabase, disconnectDatabase } from "./database/connection.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;
/**
 * Next.js reuses its connections to the API. With the default of 5 seconds, a
 * short delay there is enough to send a request on a connection that was closed
 * here, and the user sees an error.
 */
const KEEP_ALIVE_TIMEOUT_MS = 65_000;

async function start(): Promise<void> {
  await connectDatabase();

  const server = createServer(createApp());
  server.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS;

  let shuttingDown = false;
  const shutdown = (reason: string, exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ reason }, "Shutting down");

    setTimeout(() => {
      logger.error("Shutdown timed out, forcing exit");
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS).unref();

    server.close(() => {
      void disconnectDatabase().finally(() => process.exit(exitCode));
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  server.on("error", (error) => {
    logger.fatal({ err: error }, "HTTP server error");
    process.exit(1);
  });

  server.listen(env.PORT, () => {
    logger.info(`API listening on http://localhost:${env.PORT}/api/v1`);
  });
}

start().catch((error: unknown) => {
  logger.fatal({ err: error }, "Startup failed");
  process.exitCode = 1;
});
