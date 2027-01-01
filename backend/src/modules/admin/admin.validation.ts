import { z } from "zod";
import { PLAN_IDS } from "../subscriptions/plans.js";
import { USER_ROLES } from "../users/user.model.js";

const MAX_SEARCH_LENGTH = 100;

/** Values that make no sense are ignored, as in parsePageQuery. */
const userFilterSchema = z.object({
  search: z.string().trim().max(MAX_SEARCH_LENGTH).catch(""),
  plan: z.enum(PLAN_IDS).optional().catch(undefined),
  status: z.enum(["active", "deactivated"]).optional().catch(undefined),
});

export type UserFilter = z.infer<typeof userFilterSchema>;

export const parseUserFilter = (query: unknown): UserFilter =>
  userFilterSchema.parse(query);

export const updateUserSchema = z
  .object({
    isActive: z.boolean().optional(),
    role: z.enum(USER_ROLES).optional(),
  })
  .refine(
    ({ isActive, role }) => isActive !== undefined || role !== undefined,
    "Choose what to change",
  );

export type UpdateUserInput = z.infer<typeof updateUserSchema>;
