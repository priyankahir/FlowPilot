import mongoose, { type ClientSession } from "mongoose";
import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { revokeAllUserSessions } from "../auth/refresh-session.service.js";
import { PLANS } from "../subscriptions/plans.js";
import { setPlan } from "../subscriptions/subscription.service.js";
import { UserModel } from "../users/user.model.js";
import { isAdmin, lockUser } from "../users/user.service.js";
import type { AdminActionType } from "./admin-action.model.js";
import { recordAction } from "./admin-action.service.js";
import type { ChangePlanInput, UpdateUserInput } from "./admin.validation.js";
import { userNotFound } from "./user-admin.service.js";

/** Checks the role again inside the transaction, where nobody can take it away meanwhile. */
export const changeAsAdmin = <T>(
  adminId: string,
  change: (session: ClientSession) => Promise<T>,
): Promise<T> =>
  mongoose.connection.transaction(async (session) => {
    await lockUser(adminId, session);
    if (!(await isAdmin(adminId, session))) {
      throw new AppError(
        403,
        ErrorCode.FORBIDDEN,
        "You do not have access to this",
      );
    }
    return change(session);
  });

/**
 * Nobody can change their own access, so there is always an admin left. If two admins
 * remove each other at the same moment, their transactions conflict and only one succeeds.
 */
export async function updateUser(
  adminId: string,
  userId: string,
  changes: UpdateUserInput,
): Promise<void> {
  if (adminId === userId) {
    throw new AppError(
      409,
      ErrorCode.OWN_ACCOUNT,
      "You cannot change your own access. Ask another admin.",
    );
  }

  await changeAsAdmin(adminId, async (session) => {
    const before = await UserModel.findByIdAndUpdate(userId, changes, {
      session,
    });
    if (!before) throw userNotFound();

    const actions: AdminActionType[] = [];
    if (
      changes.isActive !== undefined &&
      changes.isActive !== before.isActive
    ) {
      actions.push(changes.isActive ? "user_activated" : "user_deactivated");
    }
    if (changes.role !== undefined && changes.role !== before.role) {
      actions.push(changes.role === "admin" ? "admin_added" : "admin_removed");
    }
    for (const action of actions) {
      await recordAction({ adminId, userId, action }, session);
    }
    if (changes.isActive === false) {
      await revokeAllUserSessions(before._id, session);
    }
  });
}

export async function changePlan(
  adminId: string,
  userId: string,
  input: ChangePlanInput,
): Promise<void> {
  const days = "days" in input ? input.days : undefined;
  await changeAsAdmin(adminId, async (session) => {
    const user = await UserModel.findById(userId).session(session);
    if (!user) throw userNotFound();
    if (user.role === "admin") {
      throw new AppError(
        409,
        ErrorCode.ADMIN_HAS_NO_PLAN,
        "Admins have every feature and do not need a plan",
      );
    }
    await setPlan(user._id, input, session);
    const { name } = PLANS[input.plan];
    await recordAction(
      {
        adminId,
        userId,
        action: "plan_changed",
        detail: days
          ? `${name} for ${days} ${days === 1 ? "day" : "days"}`
          : name,
      },
      session,
    );
  });
}

export async function signOutUser(
  adminId: string,
  userId: string,
): Promise<void> {
  await changeAsAdmin(adminId, async (session) => {
    const user = await UserModel.findById(userId).session(session);
    if (!user) throw userNotFound();
    await revokeAllUserSessions(user._id, session);
    await recordAction({ adminId, userId, action: "user_signed_out" }, session);
  });
}
