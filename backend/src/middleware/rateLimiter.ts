import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";
import { ErrorCode } from "../constants/errorCodes.js";
import { AppError } from "../utils/AppError.js";

export const createGlobalRateLimiter = (limit = env.RATE_LIMIT_PER_MINUTE) =>
  rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(
        new AppError(
          429,
          ErrorCode.RATE_LIMITED,
          "Too many requests. Please try again shortly.",
        ),
      );
    },
  });
