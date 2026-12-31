import type { RequestHandler, Response } from "express";
import { logger } from "../../config/logger.js";
import { ErrorCode } from "../../constants/errorCodes.js";
import { successBody } from "../../utils/apiResponse.js";
import { getAuth } from "../../middleware/authenticate.js";
import { AppError } from "../../utils/AppError.js";
import {
  clearAuthCookies,
  readRefreshToken,
  setAuthCookies,
} from "./auth.cookies.js";
import * as authService from "./auth.service.js";
import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from "./auth.validation.js";
import * as passwordResetService from "./password-reset.service.js";
import { revokeRefreshSession } from "./refresh-session.service.js";

const sendAuthResult = (
  res: Response,
  { user, tokens }: authService.AuthResult,
  message: string,
) => {
  setAuthCookies(res, tokens);
  res.json(successBody(user, message));
};

export const register: RequestHandler = async (req, res) => {
  const result = await authService.register(
    req.body as RegisterInput,
    req.get("user-agent"),
  );
  res.status(201);
  sendAuthResult(res, result, "Account created");
};

export const login: RequestHandler = async (req, res) => {
  const result = await authService.login(
    req.body as LoginInput,
    req.get("user-agent"),
  );
  sendAuthResult(res, result, "Signed in");
};

export const refresh: RequestHandler = async (req, res) => {
  try {
    const refreshToken = readRefreshToken(req);
    if (!refreshToken) {
      throw new AppError(401, ErrorCode.UNAUTHENTICATED, "Please sign in");
    }
    sendAuthResult(
      res,
      await authService.refresh(refreshToken),
      "Session refreshed",
    );
  } catch (error) {
    if (error instanceof AppError && error.statusCode === 401) {
      clearAuthCookies(res);
    }
    throw error;
  }
};

export const logout: RequestHandler = async (req, res) => {
  const refreshToken = readRefreshToken(req);
  if (refreshToken) await revokeRefreshSession(refreshToken);
  clearAuthCookies(res);
  res.json(successBody(null, "Signed out"));
};

export const forgotPassword: RequestHandler = (req, res) => {
  const { email } = req.body as ForgotPasswordInput;
  // Not awaited: the extra time for a known address would reveal that it exists.
  passwordResetService.requestPasswordReset(email).catch((error: unknown) => {
    logger.error(
      { err: error, reqId: req.id },
      "Password reset request failed",
    );
  });
  res.json(
    successBody(
      null,
      "If an account exists for this email, a reset link is on its way",
    ),
  );
};

export const resetPassword: RequestHandler = async (req, res) => {
  await passwordResetService.resetPassword(req.body as ResetPasswordInput);
  clearAuthCookies(res);
  res.json(successBody(null, "Password changed. Please sign in."));
};

export const changePassword: RequestHandler = async (req, res) => {
  const result = await authService.changePassword(
    getAuth(req).userId,
    req.body as ChangePasswordInput,
    req.get("user-agent"),
  );
  sendAuthResult(res, result, "Password changed");
};
