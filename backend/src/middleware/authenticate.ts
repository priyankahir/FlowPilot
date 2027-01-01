import type { Request, RequestHandler } from "express";
import { ErrorCode } from "../constants/errorCodes.js";
import {
  type AuthContext,
  verifyAccessToken,
} from "../modules/auth/access-token.js";
import { readAccessToken } from "../modules/auth/auth.cookies.js";
import { UserModel } from "../modules/users/user.model.js";
import { AppError } from "../utils/AppError.js";

const unauthenticated = () =>
  new AppError(401, ErrorCode.UNAUTHENTICATED, "Please sign in");

export const authenticate: RequestHandler = (req, _res, next) => {
  const token = readAccessToken(req);
  const auth = token ? verifyAccessToken(token) : undefined;
  if (!auth) throw unauthenticated();
  req.auth = auth;
  next();
};

/** The signed-in user. Use only behind `authenticate`. */
export function getAuth(req: Request): AuthContext {
  if (!req.auth) throw unauthenticated();
  return req.auth;
}

/**
 * Must come after `authenticate`. Asks the database, so somebody who is no longer an
 * admin, or whose account was deactivated, loses access at once.
 */
export const requireAdmin: RequestHandler = async (req, _res, next) => {
  const { userId } = getAuth(req);
  if (
    !(await UserModel.exists({ _id: userId, role: "admin", isActive: true }))
  ) {
    throw new AppError(
      403,
      ErrorCode.FORBIDDEN,
      "You do not have access to this",
    );
  }
  next();
};
