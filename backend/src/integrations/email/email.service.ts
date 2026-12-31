import { env } from "../../config/env.js";
import { logger } from "../../config/logger.js";

/**
 * Stands in for a real email provider by writing the link to the log. Never in
 * production, where a reset link in the logs would let its readers take over accounts.
 */
export function sendPasswordResetEmail(
  to: string,
  resetUrl: string,
): Promise<void> {
  if (env.NODE_ENV === "production") {
    logger.error("No email provider is configured: password reset not sent");
  } else {
    logger.info({ to, resetUrl }, "Password reset email (not sent)");
  }
  return Promise.resolve();
}
