import mongoose, { type QueryFilter, type Types } from "mongoose";
import { logger } from "../../config/logger.js";
import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { type Page, type PageQuery, toPage } from "../../utils/pagination.js";
import { revokeAllUserSessions } from "../auth/refresh-session.service.js";
import { PaymentModel } from "../payments/payment.model.js";
import { getEntitlements } from "../subscriptions/entitlement.service.js";
import { CURRENCY, type PlanId } from "../subscriptions/plans.js";
import { SubscriptionModel } from "../subscriptions/subscription.model.js";
import {
  type User,
  type UserDocument,
  UserModel,
} from "../users/user.model.js";
import { lockUser } from "../users/user.service.js";
import { WebsiteModel } from "../websites/website.model.js";
import type { UpdateUserInput, UserFilter } from "./admin.validation.js";

export type AdminUser = Pick<
  User,
  "name" | "email" | "role" | "isActive" | "createdAt"
> & { id: string; planId: PlanId; websiteCount: number };

export type AdminUserDetails = AdminUser & {
  /** Null on Free, which does not end. */
  currentPeriodEnd: Date | null;
  /** Everything that was paid since the account was created. */
  paid: { amount: number; currency: string };
};

const userNotFound = () =>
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

async function toUserQuery({
  search,
  plan,
  status,
}: UserFilter): Promise<QueryFilter<User>> {
  const query: QueryFilter<User> = {};
  if (search) {
    // What was typed is looked for as it is, not read as a pattern.
    const pattern = new RegExp(
      search.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&"),
      "i",
    );
    query.$or = [{ name: pattern }, { email: pattern }];
  }
  if (status) query.isActive = status === "active";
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
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize),
    UserModel.countDocuments(userQuery),
  ]);

  const userId = { $in: users.map(({ _id }) => _id) };
  const [subscriptions, websites] = await Promise.all([
    SubscriptionModel.find({ userId, ...activeSubscriptions() }),
    WebsiteModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { userId } },
      { $group: { _id: "$userId", count: { $sum: 1 } } },
    ]),
  ]);

  const results = users.map((user) => ({
    ...toBase(user),
    planId:
      subscriptions.find((item) => item.userId.equals(user._id))?.plan ??
      ("free" as const),
    websiteCount:
      websites.find((item) => item._id.equals(user._id))?.count ?? 0,
  }));
  return toPage(results, total, query);
}

export async function getUser(userId: string): Promise<AdminUserDetails> {
  const user = await UserModel.findById(userId);
  if (!user) throw userNotFound();

  const [{ plan, currentPeriodEnd }, websiteCount, [paid]] = await Promise.all([
    getEntitlements(userId),
    WebsiteModel.countDocuments({ userId }),
    PaymentModel.aggregate<{ amount: number }>([
      { $match: { userId: user._id, status: "paid", currency: CURRENCY } },
      { $group: { _id: null, amount: { $sum: "$amount" } } },
    ]),
  ]);
  return {
    ...toBase(user),
    planId: plan.id,
    currentPeriodEnd,
    websiteCount,
    paid: { amount: paid?.amount ?? 0, currency: CURRENCY },
  };
}

/**
 * Changes the access of somebody else. Since nobody can change their own, the admin who
 * makes the change is still one afterwards, so there is always at least one. That also
 * holds when two admins remove each other at the same moment: both transactions write to
 * both accounts, so the second one starts again and finds that it is not allowed any more.
 */
export async function updateUser(
  adminId: string,
  userId: string,
  changes: UpdateUserInput,
): Promise<AdminUserDetails> {
  if (adminId === userId) {
    throw new AppError(
      409,
      ErrorCode.OWN_ACCOUNT,
      "You cannot change your own access. Ask another admin.",
    );
  }

  await mongoose.connection.transaction(async (session) => {
    await lockUser(adminId, session);
    const admin = { _id: adminId, role: "admin" } as const;
    if (!(await UserModel.exists(admin).session(session))) {
      throw new AppError(
        403,
        ErrorCode.FORBIDDEN,
        "You do not have access to this",
      );
    }
    const user = await UserModel.findByIdAndUpdate(userId, changes, {
      session,
    });
    if (!user) throw userNotFound();
    if (changes.isActive === false) {
      await revokeAllUserSessions(user._id, session);
    }
  });
  logger.info(
    { adminId, userId, changes },
    "Admin changed the access of a user",
  );
  return getUser(userId);
}
