import type { RequestHandler } from "express";
import { paymentGateway } from "../../integrations/payments/index.js";
import { getAuth } from "../../middleware/authenticate.js";
import { successBody } from "../../utils/apiResponse.js";
import { getEntitlements } from "./entitlement.service.js";
import { CURRENCY, PERIOD_DAYS, PLAN_IDS, PLANS } from "./plans.js";
import { downgrade } from "./subscription.service.js";
import type { DowngradeInput } from "./subscription.validation.js";

export const listPlans: RequestHandler = (_req, res) => {
  res.json(
    successBody({
      currency: CURRENCY,
      periodDays: PERIOD_DAYS,
      plans: PLAN_IDS.map((id) => PLANS[id]),
      checkout: paymentGateway.checkout,
    }),
  );
};

export const getMySubscription: RequestHandler = async (req, res) => {
  res.json(successBody(await getEntitlements(getAuth(req).userId)));
};

export const downgradeMySubscription: RequestHandler = async (req, res) => {
  const { userId } = getAuth(req);
  const entitlements = await downgrade(userId, req.body as DowngradeInput);
  res.json(successBody(entitlements, "Plan changed"));
};
