import type { ClientSession } from "mongoose";
import { type Page, type PageQuery, toPage } from "../../utils/pagination.js";
import {
  type AdminAction,
  AdminActionModel,
  type AdminActionType,
} from "./admin-action.model.js";
import type { ActivityFilter } from "./admin.validation.js";
import { findPeople, type Person } from "./find-people.js";

export type PublicAdminAction = Pick<AdminAction, "action" | "createdAt"> & {
  id: string;
  detail: string | null;
  admin: Person;
  user: Person;
};

type NewAction = {
  adminId: string;
  userId: string;
  action: AdminActionType;
  detail?: string;
};

/** With a session, the entry exists only if the change itself was saved. */
export async function recordAction(
  action: NewAction,
  session?: ClientSession,
): Promise<void> {
  await AdminActionModel.create([action], { session });
}

export async function listActions(
  filter: ActivityFilter,
  query: PageQuery,
): Promise<Page<PublicAdminAction>> {
  const [actions, total] = await Promise.all([
    AdminActionModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize),
    AdminActionModel.countDocuments(filter),
  ]);
  const personOf = await findPeople(
    actions.flatMap(({ adminId, userId }) => [adminId, userId]),
  );
  const results = actions.map((item) => ({
    id: item.id,
    action: item.action,
    detail: item.detail ?? null,
    createdAt: item.createdAt,
    admin: personOf(item.adminId),
    user: personOf(item.userId),
  }));
  return toPage(results, total, query);
}
