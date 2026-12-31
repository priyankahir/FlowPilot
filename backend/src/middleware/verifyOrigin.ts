import type { RequestHandler } from "express";
import { env } from "../config/env.js";
import { ErrorCode } from "../constants/errorCodes.js";
import { AppError } from "../utils/AppError.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF protection. Browsers attach Origin to every request that can change data
 * and pages cannot forge it, so other sites cannot act with a user's cookies.
 */
export const verifyOrigin: RequestHandler = (req, _res, next) => {
  if (
    !SAFE_METHODS.has(req.method) &&
    req.get("origin") !== env.FRONTEND_ORIGIN
  ) {
    throw new AppError(
      403,
      ErrorCode.FORBIDDEN,
      "This request did not come from the FlowPilot website",
    );
  }
  next();
};
