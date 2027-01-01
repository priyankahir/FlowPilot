import type { QueryFilter, SortOrder, Types } from "mongoose";
import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { type Page, type PageQuery, toPage } from "../../utils/pagination.js";
import { toSearchPattern } from "../../utils/searchPattern.js";
import { RefreshSessionModel } from "../auth/refresh-session.model.js";
import { PaymentModel } from "../payments/payment.model.js";
import { getEntitlements } from "../subscriptions/entitlement.service.js";
import { CURRENCY, type PlanId } from "../subscriptions/plans.js";
import { SubscriptionModel } from "../subscriptions/subscription.model.js";
import {
  type User,
  type UserDocument,
  UserModel,
} from "../users/user.model.js";
import { WebsiteModel } from "../websites/website.model.js";
import type { UserFilter } from "./admin.validation.js";

const MAX_SESSIONS = 20;

export type AdminUser = Pick<
  User,
  "name" | "email" | "role" | "isActive" | "createdAt"
> & {
  id: string;
  planId: PlanId;
  websiteCount: number;
  /** Null if the last use is so long ago that its session was removed. */
  lastSeenAt: Date | null;
};

export type AdminUserDetails = AdminUser & {
  /** Null on Free, which does not end. */
  currentPeriodEnd: Date | null;
  /** Everything that was paid since the account was created. */
  paid: { amount: number; currency: string };
};

export type UserSession = {
  userAgent: string | null;
  signedInAt: Date;
  lastUsedAt: Date;
};

export const userNotFound = () =>
  new AppError(404, ErrorCode.NOT_FOUND, "User not found");

const toBase = (user: UserDocument) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

const activeSubscriptions = () => ({ currentPeriodEnd: { $gt: new Date() } });

const SORT_ORDERS: Record<UserFilter["sort"], Record<string, SortOrder>> = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  name: { name: 1, _id: 1 },
};
/** Makes "a" and "A" the same when names are sorted. */
const COLLATION = { locale: "en", strength: 2 };

/** A session is renewed about every 15 minutes while somebody works. */
async function findLastSeen(
  userIds: Types.ObjectId[],
): Promise<(userId: Types.ObjectId) => Date | null> {
  const sessions = await RefreshSessionModel.aggregate<{
    _id: Types.ObjectId;
    at: Date;
  }>([
    { $match: { userId: { $in: userIds } } },
    {
      $group: {
        _id: "$userId",
        at: { $max: { $ifNull: ["$rotatedAt", "$createdAt"] } },
      },
    },
  ]);
  return (userId) => sessions.find(({ _id }) => _id.equals(userId))?.at ?? null;
}

async function toUserQuery({
  search,
  plan,
  group,
}: UserFilter): Promise<QueryFilter<User>> {
  const query: QueryFilter<User> = {};
  if (search) {
    const pattern = toSearchPattern(search);
    query.$or = [{ name: pattern }, { email: pattern }];
  }
  if (group === "admins") query.role = "admin";
  else if (group) query.isActive = group === "active";
  if (plan) {
    // Users on Free are those without a paid plan.
    const subscribers = await SubscriptionModel.distinct("userId", {
      ...activeSubscriptions(),
      ...(plan !== "free" && { plan }),
    });
    query._id = plan === "free" ? { $nin: subscribers } : { $in: subscribers };
  }
  return query;
}

export async function listUsers(
  filter: UserFilter,
  query: PageQuery,
): Promise<Page<AdminUser>> {
  const userQuery = await toUserQuery(filter);
  const [users, total] = await Promise.all([
    UserModel.find(userQuery)
      .sort(SORT_ORDERS[filter.sort])
      .collation(COLLATION)
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize),
    UserModel.countDocuments(userQuery),
  ]);

  const userIds = users.map(({ _id }) => _id);
  const userId = { $in: userIds };
  const [subscriptions, websites, lastSeenOf] = await Promise.all([
    SubscriptionModel.find({ userId, ...activeSubscriptions() }),
    WebsiteModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { userId } },
      { $group: { _id: "$userId", count: { $sum: 1 } } },
    ]),
    findLastSeen(userIds),
  ]);

  const results = users.map((user) => ({
    ...toBase(user),
    planId:
      subscriptions.find((item) => item.userId.equals(user._id))?.plan ??
      ("free" as const),
    websiteCount:
      websites.find((item) => item._id.equals(user._id))?.count ?? 0,
    lastSeenAt: lastSeenOf(user._id),
  }));
  return toPage(results, total, query);
}

export async function getUser(userId: string): Promise<AdminUserDetails> {
  const user = await UserModel.findById(userId);
  if (!user) throw userNotFound();

  const [{ plan, currentPeriodEnd }, websiteCount, [paid], lastSeenOf] =
    await Promise.all([
      getEntitlements(userId),
      WebsiteModel.countDocuments({ userId }),
      PaymentModel.aggregate<{ amount: number }>([
        { $match: { userId: user._id, status: "paid", currency: CURRENCY } },
        { $group: { _id: null, amount: { $sum: "$amount" } } },
      ]),
      findLastSeen([user._id]),
    ]);
  return {
    ...toBase(user),
    planId: plan.id,
    currentPeriodEnd,
    websiteCount,
    lastSeenAt: lastSeenOf(user._id),
    paid: { amount: paid?.amount ?? 0, currency: CURRENCY },
  };
}

/** The devices on which the user is signed in, the last used one first. */
export async function listSessions(userId: string): Promise<UserSession[]> {
  const sessions = await RefreshSessionModel.find({
    userId,
    revokedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  })
    .sort({ expiresAt: -1 })
    .limit(MAX_SESSIONS);
  return sessions.map(({ userAgent, createdAt, rotatedAt }) => ({
    userAgent: userAgent ?? null,
    signedInAt: createdAt,
    lastUsedAt: rotatedAt ?? createdAt,
  }));
}
