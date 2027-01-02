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

export const createAuthRateLimiter = (
  limit = env.AUTH_RATE_LIMIT_PER_15_MINUTES,
) =>
  createLimiter("Too many attempts. Please try again in 15 minutes.", {
    windowMs: FIFTEEN_MINUTES_MS,
    limit,
  });

const getEmail: Options["keyGenerator"] = (req) =>
  (req.body as { email: string }).email;

export const createLoginFailureLimiter = (limit = 10) =>
  createLimiter("Too many failed sign-ins. Please try again in 15 minutes.", {
    windowMs: FIFTEEN_MINUTES_MS,
    limit,
    skipSuccessfulRequests: true,
    keyGenerator: getEmail,
  });

/** Protects the owner of an address from a flood of emails. */
export const createResetEmailLimiter = (limit = 3) =>
  createLimiter("Too many reset links. Please try again in 15 minutes.", {
    windowMs: FIFTEEN_MINUTES_MS,
    limit,
    keyGenerator: getEmail,
  });
