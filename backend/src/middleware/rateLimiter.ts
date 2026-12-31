import type { RequestHandler } from "express";
import { type Options, rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";
import { ErrorCode } from "../constants/errorCodes.js";
import { AppError } from "../utils/AppError.js";

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

const createLimiter = (
  message: string,
  options: Partial<Options>,
): RequestHandler =>
  rateLimit({
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new AppError(429, ErrorCode.RATE_LIMITED, message));
    },
    ...options,
  });

export const createGlobalRateLimiter = (limit = env.RATE_LIMIT_PER_MINUTE) =>
  createLimiter("Too many requests. Please try again shortly.", {
    windowMs: 60_000,
    limit,
  });

/** Slows down guessing and mass sign-up from one address. */
export const createAuthRateLimiter = (
  limit = env.AUTH_RATE_LIMIT_PER_15_MINUTES,
) =>
  createLimiter("Too many attempts. Please try again in 15 minutes.", {
    windowMs: FIFTEEN_MINUTES_MS,
    limit,
  });

/** Protects one account from guesses spread over many addresses. Needs a validated body. */
export const createLoginFailureLimiter = (limit = 10) =>
  createLimiter("Too many failed sign-ins. Please try again in 15 minutes.", {
    windowMs: FIFTEEN_MINUTES_MS,
    limit,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => (req.body as { email: string }).email,
  });
