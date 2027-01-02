import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import {
  createAuthRateLimiter,
  createLoginFailureLimiter,
  createResetEmailLimiter,
} from "../../middleware/rateLimiter.js";
import { validateBody } from "../../middleware/validateRequest.js";
import * as controller from "./auth.controller.js";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "./auth.validation.js";

const authLimiter = createAuthRateLimiter();

export const authRoutes = Router()
  .post(
    "/register",
    authLimiter,
    validateBody(registerSchema),
    controller.register,
  )
  .post(
    "/login",
    authLimiter,
    validateBody(loginSchema),
    createLoginFailureLimiter(),
    controller.login,
  )
  .post("/refresh", controller.refresh)
  .post("/logout", controller.logout)
  .post(
    "/forgot-password",
    authLimiter,
    validateBody(forgotPasswordSchema),
    createResetEmailLimiter(),
    controller.forgotPassword,
  )
  .post(
    "/reset-password",
    authLimiter,
    validateBody(resetPasswordSchema),
    controller.resetPassword,
  )
  .post(
    "/change-password",
    authLimiter,
    authenticate,
    validateBody(changePasswordSchema),
    controller.changePassword,
  );
