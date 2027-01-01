import mongoose from "mongoose";
import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { type UserDocument, UserModel } from "../users/user.model.js";
import {
  createUser,
  type PublicUser,
  toPublicUser,
} from "../users/user.service.js";
import { signAccessToken } from "./access-token.js";
import type { AuthTokens } from "./auth.cookies.js";
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
} from "./auth.validation.js";
import { hashPassword, verifyPassword } from "./password.js";
import {
  createRefreshSession,
  revokeAllUserSessions,
  revokeRefreshSession,
  rotateRefreshToken,
} from "./refresh-session.service.js";

export type AuthResult = { user: PublicUser; tokens: AuthTokens };

const toAuthResult = (
  user: UserDocument,
  refreshToken: string,
): AuthResult => ({
  user: toPublicUser(user),
  tokens: {
    accessToken: signAccessToken({ userId: user.id }),
    refreshToken,
  },
});

export async function register(
  input: RegisterInput,
  userAgent?: string,
): Promise<AuthResult> {
  const passwordHash = await hashPassword(input.password);
  const user = await createUser({
    name: input.name,
    email: input.email,
    passwordHash,
  });
  return toAuthResult(user, await createRefreshSession(user._id, userAgent));
}

export async function login(
  input: LoginInput,
  userAgent?: string,
): Promise<AuthResult> {
  const user = await UserModel.findOne({
    email: input.email,
    isActive: true,
  }).select("+passwordHash");
  const passwordMatches = await verifyPassword(
    input.password,
    user?.passwordHash,
  );
  if (!user || !passwordMatches) {
    throw new AppError(
      401,
      ErrorCode.INVALID_CREDENTIALS,
      "Incorrect email or password",
    );
  }
  return toAuthResult(user, await createRefreshSession(user._id, userAgent));
}

export async function refresh(refreshToken: string): Promise<AuthResult> {
  const session = await rotateRefreshToken(refreshToken);
  const user = await UserModel.findOne({ _id: session.userId, isActive: true });
  if (!user) {
    await revokeRefreshSession(session.token);
    throw new AppError(401, ErrorCode.UNAUTHENTICATED, "Please sign in");
  }
  return toAuthResult(user, session.token);
}

export async function changePassword(
  userId: string,
  { currentPassword, newPassword }: ChangePasswordInput,
  userAgent?: string,
): Promise<AuthResult> {
  const user = await UserModel.findOne({ _id: userId, isActive: true }).select(
    "+passwordHash",
  );
  if (!user) {
    throw new AppError(401, ErrorCode.UNAUTHENTICATED, "Please sign in");
  }
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    const message = "Your current password is incorrect";
    throw new AppError(400, ErrorCode.INVALID_CREDENTIALS, message, {
      currentPassword: [message],
    });
  }

  const passwordHash = await hashPassword(newPassword);
  await mongoose.connection.transaction(async (session) => {
    await UserModel.updateOne({ _id: user._id }, { passwordHash }, { session });
    await revokeAllUserSessions(user._id, session);
  });
  return toAuthResult(user, await createRefreshSession(user._id, userAgent));
}
