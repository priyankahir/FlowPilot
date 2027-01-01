import type { ClientSession, Types } from "mongoose";
import { ErrorCode } from "../../constants/errorCodes.js";
import { simulatePlanChange } from "../../integrations/payments/simulated-gateway.js";
import { AppError } from "../../utils/AppError.js";
import { type Entitlements, getEntitlements } from "./entitlement.service.js";
import {
  getPlansAbove,
  type PaidPlanId,
  PERIOD_DAYS,
  type PlanId,
} from "./plans.js";
import { SubscriptionModel } from "./subscription.model.js";
import type { DowngradeInput } from "./subscription.validation.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const PERIOD_MS = PERIOD_DAYS * DAY_MS;

/**
 * Starts a paid period. Buying the current plan again adds to the days that are
 * left. Another plan starts today, without the remaining days of the old one.
 */
export async function activatePlan(
  userId: Types.ObjectId,
  plan: PaidPlanId,
  session: ClientSession,
): Promise<void> {
  const now = new Date();
  const running = await SubscriptionModel.findOne({
    userId,
    plan,
    currentPeriodEnd: { $gt: now },
  }).session(session);
  const paidUntil = running?.currentPeriodEnd ?? now;

  await SubscriptionModel.updateOne(
    { userId },
    {
      plan,
      currentPeriodStart: running?.currentPeriodStart ?? now,
      currentPeriodEnd: new Date(paidUntil.getTime() + PERIOD_MS),
    },
    { session, upsert: true },
  );
}

/** Any plan, without a payment and from today on. Only for admins. */
export async function setPlan(
  userId: Types.ObjectId,
  choice: { plan: "free" } | { plan: PaidPlanId; days: number },
  session: ClientSession,
): Promise<void> {
  const now = new Date();
  if (choice.plan === "free") {
    await SubscriptionModel.updateOne(
      { userId, currentPeriodEnd: { $gt: now } },
      { currentPeriodEnd: now },
      { session },
    );
    return;
  }
  await SubscriptionModel.updateOne(
    { userId },
    {
      plan: choice.plan,
      currentPeriodStart: now,
      currentPeriodEnd: new Date(now.getTime() + choice.days * DAY_MS),
    },
    { session, upsert: true },
  );
}

/**
 * Moves to a lower plan, or returns false if there is nothing to do. The request of
 * the user and the webhook both end here. All conditions are part of the update:
 * a repeated message changes nothing, a plan is never raised, and a message that
 * comes late does not end a period that was paid for after it.
 */
export async function applyDowngrade(
  userId: string,
  plan: PlanId,
  occurredAt: Date,
  session?: ClientSession,
): Promise<boolean> {
  const now = new Date();
  const { matchedCount } = await SubscriptionModel.updateOne(
    {
      userId,
      plan: { $in: getPlansAbove(plan) },
      currentPeriodStart: { $lte: occurredAt },
      currentPeriodEnd: { $gt: now },
    },
    plan === "free" ? { currentPeriodEnd: now } : { plan },
    { session },
  );
  return matchedCount > 0;
}

/** Takes effect immediately. */
export async function downgrade(
  userId: string,
  { plan }: DowngradeInput,
): Promise<Entitlements> {
  const now = new Date();
  if (!(await applyDowngrade(userId, plan, now))) {
    throw new AppError(
      409,
      ErrorCode.PLAN_CHANGE_NOT_ALLOWED,
      "Choose a plan below your current one",
    );
  }
  simulatePlanChange(userId, plan, now);
  return getEntitlements(userId);
}
