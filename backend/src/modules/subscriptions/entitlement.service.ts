import { type Plan, PLANS } from "./plans.js";
import { SubscriptionModel } from "./subscription.model.js";

export type Entitlements = {
  plan: Plan;
  /** Null on Free, which does not end. */
  currentPeriodEnd: Date | null;
};

/**
 * What a user may do right now. Every plan check goes through here, so an
 * expired subscription loses its benefits at once, without a cleanup job.
 */
export async function getEntitlements(userId: string): Promise<Entitlements> {
  const subscription = await SubscriptionModel.findOne({
    userId,
    currentPeriodEnd: { $gt: new Date() },
  });
  return subscription
    ? {
        plan: PLANS[subscription.plan],
        currentPeriodEnd: subscription.currentPeriodEnd,
      }
    : { plan: PLANS.free, currentPeriodEnd: null };
}
