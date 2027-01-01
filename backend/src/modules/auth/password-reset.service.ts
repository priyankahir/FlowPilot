import mongoose, { type ClientSession, type Types } from "mongoose";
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

export async function createPasswordLink(
  userId: Types.ObjectId,
  expiresAt: Date,
  session?: ClientSession,
): Promise<URL> {
  const token = createRandomToken();
  await PasswordResetTokenModel.deleteMany({ userId }, { session });
  await PasswordResetTokenModel.create(
    [{ userId, tokenHash: hashToken(token), expiresAt }],
    { session },
  );

  const url = new URL("/reset-password", env.FRONTEND_ORIGIN);
  url.searchParams.set("token", token);
  return url;
}

/** Does nothing for unknown addresses. The caller must not reveal which case it was. */
export async function requestPasswordReset(email: string): Promise<void> {
  const user = await UserModel.findOne({ email, isActive: true });
  if (!user) return;

  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  const link = await createPasswordLink(user._id, expiresAt);
  await sendPasswordResetEmail(user.email, link.href);
}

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
