import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateBody } from "../../middleware/validateRequest.js";
import {
  downgradeMySubscription,
  getMySubscription,
  listPlans,
} from "./subscription.controller.js";
import { downgradeSchema } from "./subscription.validation.js";

export const subscriptionRoutes = Router()
  .get("/plans", listPlans)
  .get("/me", authenticate, getMySubscription)
  .post(
    "/me/downgrade",
    authenticate,
    validateBody(downgradeSchema),
    downgradeMySubscription,
  );
