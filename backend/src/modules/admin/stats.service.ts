import type { AccumulatorOperator, Model } from "mongoose";
import { AuditRunModel } from "../audits/audit-run.model.js";
import { PaymentModel } from "../payments/payment.model.js";
import { CURRENCY, PLAN_IDS, type PlanId } from "../subscriptions/plans.js";
import { SubscriptionModel } from "../subscriptions/subscription.model.js";
import { UserModel } from "../users/user.model.js";
import { WebsiteModel } from "../websites/website.model.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const PERIOD_DAYS = 30;

type Totals = {
  newUsers: number;
  /** In minor units. */
  revenue: number;
  payments: number;
  completed: number;
  failed: number;
};
type Day = { date: string } & Totals;

export type Stats = {
  currency: string;
  users: {
    total: number;
    active: number;
    deactivated: number;
    admins: number;
  };
  /** From the lowest plan to the highest. */
  plans: { id: PlanId; users: number }[];
  websites: { total: number; active: number };
  queue: { waiting: number; running: number };
  /** The last 30 days in UTC, today last. */
  days: Day[];
  current: Totals;
  /** The 30 days before, to compare with. */
  previous: Totals;
};

const NOTHING: Totals = {
  newUsers: 0,
  revenue: 0,
  payments: 0,
  completed: 0,
  failed: 0,
};

const toDate = (time: number) => new Date(time).toISOString().slice(0, 10);

const sumDays = (days: Day[]): Totals =>
  days.reduce(
    (sum, day) => ({
      newUsers: sum.newUsers + day.newUsers,
      revenue: sum.revenue + day.revenue,
      payments: sum.payments + day.payments,
      completed: sum.completed + day.completed,
      failed: sum.failed + day.failed,
    }),
    NOTHING,
  );

type Measures = Record<string, AccumulatorOperator>;

/** One entry for each day on which something happened. */
async function groupByDay<T>(
  model: Model<T>,
  dateField: string,
  since: Date,
  measures: Measures,
  filter: object = {},
): Promise<Map<string, Partial<Totals>>> {
  const groups = await model.aggregate<{ _id: string } & Partial<Totals>>([
    { $match: { ...filter, [dateField]: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { date: `$${dateField}`, format: "%Y-%m-%d" } },
        ...measures,
      },
    },
  ]);
  return new Map(groups.map(({ _id, ...totals }) => [_id, totals]));
}

const countStatus = (status: string) => ({
  $sum: { $cond: [{ $eq: ["$status", status] }, 1, 0] },
});

/** Days on which nothing happened are part of the answer, so a gap can be seen. */
async function readDays(now: Date): Promise<Day[]> {
  const today = Date.parse(toDate(now.getTime()));
  const firstDay = today - (2 * PERIOD_DAYS - 1) * DAY_MS;
  const since = new Date(firstDay);

  const sources = await Promise.all([
    groupByDay(UserModel, "createdAt", since, { newUsers: { $sum: 1 } }),
    groupByDay(
      PaymentModel,
      "paidAt",
      since,
      { revenue: { $sum: "$amount" }, payments: { $sum: 1 } },
      { status: "paid", currency: CURRENCY },
    ),
    groupByDay(AuditRunModel, "createdAt", since, {
      completed: countStatus("completed"),
      failed: countStatus("failed"),
    }),
  ]);
  return Array.from({ length: 2 * PERIOD_DAYS }, (_, index) => {
    const date = toDate(firstDay + index * DAY_MS);
    return Object.assign(
      { date, ...NOTHING },
      ...sources.map((source) => source.get(date)),
    ) as Day;
  });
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

/** The state of the whole service on one page. */
export async function getStats(now = new Date()): Promise<Stats> {
  const [
    days,
    plans,
    total,
    deactivated,
    admins,
    websiteTotal,
    activeWebsites,
    waiting,
    running,
  ] = await Promise.all([
    readDays(now),
    countPaidPlans(now),
    UserModel.countDocuments(),
    UserModel.countDocuments({ isActive: false }),
    UserModel.countDocuments({ role: "admin" }),
    WebsiteModel.estimatedDocumentCount(),
    WebsiteModel.countDocuments({ status: "active" }),
    AuditRunModel.countDocuments({ status: "pending" }),
    AuditRunModel.countDocuments({ status: "processing" }),
  ]);

  // Nothing is stored for Free: everybody without a paid plan is on it.
  const paidUsers = [...plans.values()].reduce((sum, n) => sum + n, 0);
  plans.set("free", total - paidUsers);

  return {
    currency: CURRENCY,
    users: { total, active: total - deactivated, deactivated, admins },
    plans: PLAN_IDS.map((id) => ({ id, users: plans.get(id) ?? 0 })),
    websites: { total: websiteTotal, active: activeWebsites },
    queue: { waiting, running },
    days: days.slice(PERIOD_DAYS),
    current: sumDays(days.slice(PERIOD_DAYS)),
    previous: sumDays(days.slice(0, PERIOD_DAYS)),
  };
}
