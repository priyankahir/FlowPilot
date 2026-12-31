import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { type Entitlements, getEntitlements } from "./entitlement.service.js";
import { getPlansAbove } from "./plans.js";
import { SubscriptionModel } from "./subscription.model.js";
import type { DowngradeInput } from "./subscription.validation.js";

/**
 * Takes effect immediately. The condition on the current plan is part of the
 * update, so a repeated or late request can never raise a plan.
 */
export async function downgrade(
  userId: string,
  { plan }: DowngradeInput,
): Promise<Entitlements> {
  const now = new Date();
  const result = await SubscriptionModel.updateOne(
    {
      userId,
      plan: { $in: getPlansAbove(plan) },
      currentPeriodEnd: { $gt: now },
    },
    plan === "free" ? { currentPeriodEnd: now } : { plan },
  );
  if (result.matchedCount === 0) {
    throw new AppError(
      409,
      ErrorCode.PLAN_CHANGE_NOT_ALLOWED,
      "Choose a plan below your current one",
    );
  }
  return getEntitlements(userId);
}
