import mongoose from "mongoose";
import { env } from "../../config/env.js";
import { ErrorCode } from "../../constants/errorCodes.js";
import { sendPasswordResetEmail } from "../../integrations/email/email.service.js";
import { AppError } from "../../utils/AppError.js";
import { createRandomToken, hashToken } from "../../utils/token.js";
import { UserModel } from "../users/user.model.js";
import type { ResetPasswordInput } from "./auth.validation.js";
import { hashPassword } from "./password.js";
import { PasswordResetTokenModel } from "./password-reset-token.model.js";
import { revokeAllUserSessions } from "./refresh-session.service.js";

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

/** Does nothing for unknown addresses. The caller must not reveal which case it was. */
export async function requestPasswordReset(email: string): Promise<void> {
  const user = await UserModel.findOne({ email, isActive: true });
  if (!user) return;

  const token = createRandomToken();
  await PasswordResetTokenModel.deleteMany({ userId: user._id });
  await PasswordResetTokenModel.create({
    userId: user._id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
  });

  const resetUrl = new URL("/reset-password", env.FRONTEND_ORIGIN);
  resetUrl.searchParams.set("token", token);
  await sendPasswordResetEmail(user.email, resetUrl.href);
}

/** Uses up the token, changes the password and signs out every device, or does none of it. */
export async function resetPassword({
  token,
  password,
}: ResetPasswordInput): Promise<void> {
  const passwordHash = await hashPassword(password);

  await mongoose.connection.transaction(async (session) => {
    const resetToken = await PasswordResetTokenModel.findOneAndDelete(
      { tokenHash: hashToken(token), expiresAt: { $gt: new Date() } },
      { session },
    );
    if (!resetToken) {
      throw new AppError(
        400,
        ErrorCode.INVALID_RESET_TOKEN,
        "This reset link is invalid or has expired. Please request a new one.",
      );
    }
    await UserModel.updateOne(
      { _id: resetToken.userId },
      { passwordHash },
      { session },
    );
    await revokeAllUserSessions(resetToken.userId, session);
  });
}
