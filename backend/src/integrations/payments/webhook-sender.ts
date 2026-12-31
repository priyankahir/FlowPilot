import { env } from "../../config/env.js";
import { logger } from "../../config/logger.js";

/**
 * Plays the part of the provider's servers: a real HTTP request to the public
 * webhook address. A provider would also repeat it after a failure.
 */
export async function sendWebhook(
  body: string,
  headers: Record<string, string>,
): Promise<void> {
  try {
    const response = await fetch(
      `http://127.0.0.1:${env.PORT}/api/v1/payments/webhook`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body,
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!response.ok) {
      logger.warn({ status: response.status }, "Simulated webhook refused");
    }
  } catch (error) {
    logger.warn({ err: error }, "Simulated webhook not delivered");
  }
}
