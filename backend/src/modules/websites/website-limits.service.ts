import mongoose, { type ClientSession } from "mongoose";
import { getEntitlements } from "../subscriptions/entitlement.service.js";
import { getPlansBelow, type Plan } from "../subscriptions/plans.js";
import { lockUser } from "../users/user.service.js";
import { WebsiteModel } from "./website.model.js";

/** Runs changes for one user one after another, so limits hold when requests race. */
export const changeWebsites = <T>(
  userId: string,
  change: (session: ClientSession) => Promise<T>,
): Promise<T> =>
  mongoose.connection.transaction(async (session) => {
    await lockUser(userId, session);
    return change(session);
  });

async function matchesPlan(userId: string, plan: Plan): Promise<boolean> {
  const [activeCount, outdated] = await Promise.all([
    WebsiteModel.countDocuments({ userId, status: "active" }),
    WebsiteModel.exists({
      userId,
      $or: [
        { auditIntervalMinutes: { $lt: plan.minAuditIntervalMinutes } },
        { pausedByPlan: { $in: getPlansBelow(plan.id) } },
      ],
    }),
  ]);
  return !outdated && activeCount <= (plan.maxWebsites ?? Infinity);
}

/**
 * Brings stored websites in line with the plan in force now. It runs when they
 * are used rather than when the plan changes, because a plan can also simply
 * expire. Websites over the limit are paused, starting with the newest. Those
 * paused by a lower plan resume. Nothing is deleted.
 */
export async function applyPlanLimits(userId: string): Promise<void> {
  const { plan } = await getEntitlements(userId);
  if (await matchesPlan(userId, plan)) return;

  await changeWebsites(userId, async (session) => {
    await WebsiteModel.updateMany(
      { userId, auditIntervalMinutes: { $lt: plan.minAuditIntervalMinutes } },
      { auditIntervalMinutes: plan.minAuditIntervalMinutes },
      { session },
    );

    // "active" sorts before "paused", so running websites keep their place.
    const candidates = await WebsiteModel.find({
      userId,
      $or: [
        { status: "active" },
        { pausedByPlan: { $in: getPlansBelow(plan.id) } },
      ],
    })
      .sort({ status: 1, createdAt: 1, _id: 1 })
      .select("_id")
      .session(session);
    const limit = plan.maxWebsites ?? candidates.length;

    await WebsiteModel.updateMany(
      { _id: { $in: candidates.slice(0, limit) } },
      { $set: { status: "active" }, $unset: { pausedByPlan: 1 } },
      { session },
    );
    await WebsiteModel.updateMany(
      { _id: { $in: candidates.slice(limit) } },
      { status: "paused", pausedByPlan: plan.id },
      { session },
    );
  });
}
