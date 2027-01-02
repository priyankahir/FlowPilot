import type { ClientSession } from "mongoose";
import { findPage, type Page, type PageQuery } from "../../utils/pagination.js";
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
  const page = await findPage(AdminActionModel, filter, query);
  const personOf = await findPeople(
    page.results.flatMap(({ adminId, userId }) => [adminId, userId]),
  );
  const results = page.results.map((item) => ({
    id: item.id,
    action: item.action,
    detail: item.detail ?? null,
    createdAt: item.createdAt,
    admin: personOf(item.adminId),
    user: personOf(item.userId),
  }));
  return { ...page, results };
}
