import type { Types } from "mongoose";
import { AuditRunModel } from "../audits/audit-run.model.js";
import { PaymentModel } from "../payments/payment.model.js";
import { CURRENCY, PLAN_IDS, type PlanId } from "../subscriptions/plans.js";
import { SubscriptionModel } from "../subscriptions/subscription.model.js";
import { UserModel } from "../users/user.model.js";
import { WebsiteModel } from "../websites/website.model.js";

const DAY_MS = 24 * 60 * 60 * 1000;
/** For new users and revenue. */
const PERIOD_DAYS = 30;
const AUDIT_DAYS = 14;
const MAX_FAILURES = 5;

type AuditDay = { date: string; completed: number; failed: number };

type AuditFailure = {
  id: string;
  website: { name: string; url: string };
  user: { id: string; name: string };
  reason: string | null;
  failedAt: Date;
};

export type Stats = {
  periodDays: number;
  users: { total: number; new: number; deactivated: number };
  /** From the lowest plan to the highest. */
  plans: { id: PlanId; users: number }[];
  revenue: { amount: number; currency: string; payments: number };
  websites: { total: number; active: number };
  audits: {
    waiting: number;
    running: number;
    /** One entry for each day in UTC, today last. */
    days: AuditDay[];
    latestFailures: AuditFailure[];
  };
};

const toDate = (time: number) => new Date(time).toISOString().slice(0, 10);

async function countUsers(since: Date): Promise<Stats["users"]> {
  const [total, added, deactivated] = await Promise.all([
    UserModel.estimatedDocumentCount(),
    UserModel.countDocuments({ createdAt: { $gte: since } }),
    UserModel.countDocuments({ isActive: false }),
  ]);
  return { total, new: added, deactivated };
}

async function countPaidPlans(now: Date): Promise<Map<PlanId, number>> {
  const groups = await SubscriptionModel.aggregate<{
    _id: PlanId;
    users: number;
  }>([
    { $match: { currentPeriodEnd: { $gt: now } } },
    { $group: { _id: "$plan", users: { $sum: 1 } } },
  ]);
  return new Map(groups.map(({ _id, users }) => [_id, users]));
}

async function sumRevenue(since: Date): Promise<Stats["revenue"]> {
  const [sum] = await PaymentModel.aggregate<{
    amount: number;
    payments: number;
  }>([
    { $match: { status: "paid", paidAt: { $gte: since }, currency: CURRENCY } },
    {
      $group: {
        _id: null,
        amount: { $sum: "$amount" },
        payments: { $sum: 1 },
      },
    },
  ]);
  return {
    amount: sum?.amount ?? 0,
    payments: sum?.payments ?? 0,
    currency: CURRENCY,
  };
}

/** Days without audits are part of the answer, so a gap can be seen. */
async function countAuditsByDay(firstDay: number): Promise<AuditDay[]> {
  const counts = await AuditRunModel.aggregate<AuditDay>([
    { $match: { createdAt: { $gte: new Date(firstDay) } } },
    {
      $group: {
        _id: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d" } },
        completed: {
          $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
        },
        failed: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } },
      },
    },
    { $project: { _id: 0, date: "$_id", completed: 1, failed: 1 } },
  ]);
  return Array.from({ length: AUDIT_DAYS }, (_, index) => {
    const date = toDate(firstDay + index * DAY_MS);
    return (
      counts.find((day) => day.date === date) ?? {
        date,
        completed: 0,
        failed: 0,
      }
    );
  });
}

async function findLatestFailures(firstDay: number): Promise<AuditFailure[]> {
  const runs = await AuditRunModel.find({
    status: "failed",
    createdAt: { $gte: new Date(firstDay) },
  })
    .sort({ createdAt: -1 })
    .limit(MAX_FAILURES)
    .populate<{
      userId: { _id: Types.ObjectId; name: string } | null;
      websiteId: { name: string; url: string } | null;
    }>([
      { path: "userId", select: "name" },
      { path: "websiteId", select: "-_id name url" },
    ])
    .lean();

  return runs.flatMap(({ _id, userId, websiteId, ...run }) =>
    userId && websiteId
      ? [
          {
            id: _id.toString(),
            website: websiteId,
            user: { id: userId._id.toString(), name: userId.name },
            reason: run.failureReason ?? null,
            failedAt: run.finishedAt ?? run.createdAt,
          },
        ]
      : [],
  );
}

/** The state of the whole service on one page. */
export async function getStats(now = new Date()): Promise<Stats> {
  const since = new Date(now.getTime() - PERIOD_DAYS * DAY_MS);
  const today = Date.parse(toDate(now.getTime()));
  const firstDay = today - (AUDIT_DAYS - 1) * DAY_MS;

  const [
    users,
    paidPlans,
    revenue,
    websiteTotal,
    activeWebsites,
    waiting,
    running,
    days,
    latestFailures,
  ] = await Promise.all([
    countUsers(since),
    countPaidPlans(now),
    sumRevenue(since),
    WebsiteModel.estimatedDocumentCount(),
    WebsiteModel.countDocuments({ status: "active" }),
    AuditRunModel.countDocuments({ status: "pending" }),
    AuditRunModel.countDocuments({ status: "processing" }),
    countAuditsByDay(firstDay),
    findLatestFailures(firstDay),
  ]);

  // Nothing is stored for Free: everybody without a paid plan is on it.
  const paidUsers = [...paidPlans.values()].reduce((sum, n) => sum + n, 0);
  paidPlans.set("free", users.total - paidUsers);

  return {
    periodDays: PERIOD_DAYS,
    users,
    plans: PLAN_IDS.map((id) => ({ id, users: paidPlans.get(id) ?? 0 })),
    revenue,
    websites: { total: websiteTotal, active: activeWebsites },
    audits: { waiting, running, days, latestFailures },
  };
}
