import { Router } from "express";
import { adminRoutes } from "./modules/admin/admin.routes.js";
import { assistantRoutes } from "./modules/assistant/assistant.routes.js";
import { auditRoutes } from "./modules/audits/audit.routes.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { healthRoutes } from "./modules/health/health.routes.js";
import { paymentRoutes } from "./modules/payments/payment.routes.js";
import { recommendationRoutes } from "./modules/recommendations/recommendation.routes.js";
import { subscriptionRoutes } from "./modules/subscriptions/subscription.routes.js";
import { userRoutes } from "./modules/users/user.routes.js";
import { websiteRoutes } from "./modules/websites/website.routes.js";

export const apiRoutes = Router()
  .use("/health", healthRoutes)
  .use("/auth", authRoutes)
  .use("/users", userRoutes)
  .use("/subscriptions", subscriptionRoutes)
  .use("/payments", paymentRoutes)
  .use("/websites", websiteRoutes)
  .use("/audits", auditRoutes)
  .use("/recommendations", recommendationRoutes)
  .use("/assistant", assistantRoutes)
  .use("/admin", adminRoutes);
