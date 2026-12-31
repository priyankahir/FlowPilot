import { randomUUID } from "node:crypto";
import type { ClientSession, Types } from "mongoose";
import { logger } from "../../config/logger.js";
import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { createRandomToken, hashToken } from "../../utils/token.js";
import { RefreshSessionModel } from "./refresh-session.model.js";

export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Two tabs may refresh together; the slower one must not look like a thief. */
const ROTATION_GRACE_MS = 10_000;

/** The session id is part of the token so that any old token can be traced to its session. */
const formatToken = (sessionId: string, secret: string) =>
  `${sessionId}.${secret}`;

const parseToken = (token: string) => {
  const [sessionId = "", secret = ""] = token.split(".");
  return { sessionId, tokenHash: hashToken(secret) };
};

const expiryFrom = (now: Date) =>
  new Date(now.getTime() + REFRESH_TOKEN_TTL_MS);

const sessionEnded = () =>
  new AppError(
    401,
    ErrorCode.UNAUTHENTICATED,
    "Your session has ended. Please sign in again.",
  );

export async function createRefreshSession(
  userId: Types.ObjectId,
  userAgent?: string,
): Promise<string> {
  const sessionId = randomUUID();
  const secret = createRandomToken();
  await RefreshSessionModel.create({
    _id: sessionId,
    userId,
    tokenHash: hashToken(secret),
    expiresAt: expiryFrom(new Date()),
    userAgent: userAgent?.slice(0, 300),
  });
  return formatToken(sessionId, secret);
}

/**
 * Exchanges a refresh token for a new one. The swap is a single conditional
 * update, so of several simultaneous requests exactly one succeeds.
 */
export async function rotateRefreshToken(
  token: string,
): Promise<{ userId: Types.ObjectId; token: string }> {
  const now = new Date();
  const { sessionId, tokenHash } = parseToken(token);
  const nextSecret = createRandomToken();

  const rotated = await RefreshSessionModel.findOneAndUpdate(
    {
      _id: sessionId,
      tokenHash,
      revokedAt: { $exists: false },
      expiresAt: { $gt: now },
    },
    {
      tokenHash: hashToken(nextSecret),
      previousTokenHash: tokenHash,
      rotatedAt: now,
      expiresAt: expiryFrom(now),
    },
  );
  if (rotated) {
    return {
      userId: rotated.userId,
      token: formatToken(sessionId, nextSecret),
    };
  }

  const session = await RefreshSessionModel.findById(sessionId);
  if (!session || session.revokedAt || session.expiresAt <= now) {
    throw sessionEnded();
  }

  const wasJustRotated =
    session.previousTokenHash === tokenHash &&
    session.rotatedAt !== undefined &&
    now.getTime() - session.rotatedAt.getTime() < ROTATION_GRACE_MS;
  if (wasJustRotated) {
    throw new AppError(
      409,
      ErrorCode.REFRESH_CONFLICT,
      "The session was just refreshed",
    );
  }

  logger.warn(
    { sessionId, userId: session.userId },
    "Refresh token reuse detected, session revoked",
  );
  await revokeRefreshSession(token);
  throw sessionEnded();
}

export async function revokeRefreshSession(token: string): Promise<void> {
  await RefreshSessionModel.updateOne(
    { _id: parseToken(token).sessionId, revokedAt: { $exists: false } },
    { revokedAt: new Date() },
  );
}

export async function revokeAllUserSessions(
  userId: Types.ObjectId,
  dbSession?: ClientSession,
): Promise<void> {
  await RefreshSessionModel.updateMany(
    { userId, revokedAt: { $exists: false } },
    { revokedAt: new Date() },
    { session: dbSession },
  );
}
