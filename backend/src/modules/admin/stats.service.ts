import type { AccumulatorOperator, Model, Types } from "mongoose";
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

type PlanSales = { purchases: number; revenue: number };

export type Stats = {
  currency: string;
  users: {
    total: number;
    active: number;
    deactivated: number;
    admins: number;
  };
  plans: ({ id: PlanId; users: number } & PlanSales)[];
  websites: { total: number; active: number };
  queue: { waiting: number; running: number };
  days: Day[];
  current: Totals;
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

async function countPaidPlans(
  now: Date,
  adminIds: Types.ObjectId[],
): Promise<Map<PlanId, number>> {
  const groups = await SubscriptionModel.aggregate<{
    _id: PlanId;
    users: number;
  }>([
    { $match: { currentPeriodEnd: { $gt: now }, userId: { $nin: adminIds } } },
    { $group: { _id: "$plan", users: { $sum: 1 } } },
  ]);
  return new Map(groups.map(({ _id, users }) => [_id, users]));
}

async function sumSales(): Promise<Map<PlanId, PlanSales>> {
  const groups = await PaymentModel.aggregate<{ _id: PlanId } & PlanSales>([
    { $match: { status: "paid", currency: CURRENCY } },
    {
      $group: {
        _id: "$plan",
        purchases: { $sum: 1 },
        revenue: { $sum: "$amount" },
      },
    },
  ]);
  return new Map(groups.map(({ _id, ...sales }) => [_id, sales]));
}

export async function getStats(now = new Date()): Promise<Stats> {
  const admins = await UserModel.find({ role: "admin" }).select("_id");
  const adminIds = admins.map(({ _id }) => _id);
  const [
    days,
    plans,
    sales,
    total,
    deactivated,
    websiteTotal,
    activeWebsites,
    waiting,
    running,
  ] = await Promise.all([
    readDays(now),
    countPaidPlans(now, adminIds),
    sumSales(),
    UserModel.countDocuments(),
    UserModel.countDocuments({ isActive: false }),
    WebsiteModel.estimatedDocumentCount(),
    WebsiteModel.countDocuments({ status: "active" }),
    AuditRunModel.countDocuments({ status: "pending" }),
    AuditRunModel.countDocuments({ status: "processing" }),
  ]);

  // Nothing is stored for Free: everybody without a paid plan is on it.
  const paidUsers = [...plans.values()].reduce((sum, n) => sum + n, 0);
  plans.set("free", total - admins.length - paidUsers);

  return {
    currency: CURRENCY,
    users: {
      total,
      active: total - deactivated,
      deactivated,
      admins: admins.length,
    },
    plans: PLAN_IDS.map((id) => ({
      id,
      users: plans.get(id) ?? 0,
      purchases: 0,
      revenue: 0,
      ...sales.get(id),
    })),
    websites: { total: websiteTotal, active: activeWebsites },
    queue: { waiting, running },
    days: days.slice(PERIOD_DAYS),
    current: sumDays(days.slice(PERIOD_DAYS)),
    previous: sumDays(days.slice(0, PERIOD_DAYS)),
  };
}
