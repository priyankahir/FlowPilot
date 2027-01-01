import { isAdmin } from "../users/user.service.js";
import { ADMIN_ACCESS, type Plan, PLANS } from "./plans.js";
import { SubscriptionModel } from "./subscription.model.js";

export type Entitlements = {
  plan: Plan;
  currentPeriodEnd: Date | null;
};

/**
 * What a user may do right now. Every plan check goes through here, so an
 * expired subscription loses its benefits at once, without a cleanup job.
 */
export async function getEntitlements(userId: string): Promise<Entitlements> {
  const [hasAdminAccess, subscription] = await Promise.all([
    isAdmin(userId),
    SubscriptionModel.findOne({
      userId,
      currentPeriodEnd: { $gt: new Date() },
    }),
  ]);
  if (hasAdminAccess) return { plan: ADMIN_ACCESS, currentPeriodEnd: null };
  return subscription
    ? {
        plan: PLANS[subscription.plan],
        currentPeriodEnd: subscription.currentPeriodEnd,
      }
    : { plan: PLANS.free, currentPeriodEnd: null };
}
