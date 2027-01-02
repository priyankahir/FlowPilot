import { env } from "../../config/env.js";
import { logger } from "../../config/logger.js";
import { sendEmail } from "./index.js";

const createResetHtml = (resetUrl: string): string => `
<div style="max-width:480px;margin:0 auto;padding:24px;font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#0f172a">
  <h1 style="font-size:22px">Choose a new password</h1>
  <p>Somebody asked for a new password for your FlowPilot account. The link works once, within 30 minutes.</p>
  <p style="margin:24px 0">
    <a href="${resetUrl}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#1d4ed8;color:#ffffff;font-weight:bold;text-decoration:none">Choose a new password</a>
  </p>
  <p>If the button does not work, open this address:<br><a href="${resetUrl}" style="word-break:break-all">${resetUrl}</a></p>
  <p style="color:#475569">If it was not you, ignore this email. Your password stays the same.</p>
</div>`;

/**
 * Without a provider, the link is written to the log. Never in production, where a
 * reset link in the logs would let its readers take over accounts.
 */
export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string,
): Promise<void> {
  if (sendEmail) {
    await sendEmail({
      to,
      subject: "Choose a new password for FlowPilot",
      html: createResetHtml(resetUrl),
    });
  } else if (env.NODE_ENV === "production") {
    logger.error("No email provider is configured: password reset not sent");
  } else {
    logger.info({ to, resetUrl }, "Password reset email (not sent)");
  }
}
