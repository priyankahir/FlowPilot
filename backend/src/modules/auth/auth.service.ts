import mongoose from "mongoose";
import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { type UserDocument, UserModel } from "../users/user.model.js";
import { type PublicUser, toPublicUser } from "../users/user.service.js";
import { signAccessToken } from "./access-token.js";
import type { AuthTokens } from "./auth.cookies.js";
import type { LoginInput, RegisterInput } from "./auth.validation.js";
import { hashPassword, verifyPassword } from "./password.js";
import {
  createRefreshSession,
  revokeRefreshSession,
  rotateRefreshToken,
} from "./refresh-session.service.js";

export type AuthResult = { user: PublicUser; tokens: AuthTokens };

const DUPLICATE_KEY = 11000;

const toAuthResult = (
  user: UserDocument,
  refreshToken: string,
): AuthResult => ({
  user: toPublicUser(user),
  tokens: {
    accessToken: signAccessToken({
      userId: user.id,
      role: user.role,
    }),
    refreshToken,
  },
});

export async function register(
  input: RegisterInput,
  userAgent?: string,
): Promise<AuthResult> {
  const passwordHash = await hashPassword(input.password);
  let user: UserDocument;
  try {
    user = await UserModel.create({
      name: input.name,
      email: input.email,
      passwordHash,
    });
  } catch (error) {
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === DUPLICATE_KEY
    ) {
      const message = "An account with this email already exists";
      throw new AppError(409, ErrorCode.EMAIL_TAKEN, message, {
        email: [message],
      });
    }
    throw error;
  }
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
