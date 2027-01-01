import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { RUN_STATUSES } from "../audits/audit-run.model.js";
import { emailSchema } from "../auth/auth.validation.js";
import { PAYMENT_STATUSES } from "../payments/payment.model.js";
import { PAID_PLAN_IDS, PLAN_IDS } from "../subscriptions/plans.js";
import { USER_ROLES } from "../users/user.model.js";
import { userNameSchema } from "../users/user.validation.js";
import { WEBSITE_STATUSES } from "../websites/website.model.js";

const MAX_SEARCH_LENGTH = 100;
const MAX_PLAN_DAYS = 365;

const search = z.string().trim().max(MAX_SEARCH_LENGTH).catch("");

/** The database would look for entries without a value, not for all of them. */
const dropMissing = <T extends object>(filter: T): T =>
  Object.fromEntries(
    Object.entries(filter).filter(([, value]) => value !== undefined),
  ) as T;

const userFilterSchema = z.object({
  search,
  plan: z.enum(PLAN_IDS).optional().catch(undefined),
  group: z
    .enum(["active", "deactivated", "admins"])
    .optional()
    .catch(undefined),
  sort: z.enum(["newest", "oldest", "name"]).catch("newest"),
});
export type UserFilter = z.infer<typeof userFilterSchema>;
export const parseUserFilter = (query: unknown): UserFilter =>
  userFilterSchema.parse(query);

const websiteFilterSchema = z.object({
  search,
  status: z.enum(WEBSITE_STATUSES).optional().catch(undefined),
});
export type WebsiteFilter = z.infer<typeof websiteFilterSchema>;
export const parseWebsiteFilter = (query: unknown): WebsiteFilter =>
  websiteFilterSchema.parse(query);

const auditFilterSchema = z.object({
  status: z.enum(RUN_STATUSES).optional().catch(undefined),
});
export type AuditFilter = z.infer<typeof auditFilterSchema>;
export const parseAuditFilter = (query: unknown): AuditFilter =>
  dropMissing(auditFilterSchema.parse(query));

const paymentFilterSchema = z.object({
  status: z.enum(PAYMENT_STATUSES).optional().catch(undefined),
  plan: z.enum(PAID_PLAN_IDS).optional().catch(undefined),
});
export type PaymentFilter = z.infer<typeof paymentFilterSchema>;
export const parsePaymentFilter = (query: unknown): PaymentFilter =>
  dropMissing(paymentFilterSchema.parse(query));

const activityFilterSchema = z.object({
  userId: z
    .string()
    .refine((id) => isValidObjectId(id))
    .optional()
    .catch(undefined),
});
export type ActivityFilter = z.infer<typeof activityFilterSchema>;
export const parseActivityFilter = (query: unknown): ActivityFilter =>
  dropMissing(activityFilterSchema.parse(query));

export const inviteUserSchema = z.object({
  name: userNameSchema,
  email: emailSchema,
  role: z.enum(USER_ROLES),
});
export type InviteUserInput = z.infer<typeof inviteUserSchema>;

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

export const changePlanSchema = z.discriminatedUnion("plan", [
  z.object({ plan: z.literal("free") }),
  z.object({
    plan: z.enum(PAID_PLAN_IDS),
    days: z.number().int().min(1).max(MAX_PLAN_DAYS),
  }),
]);
export type ChangePlanInput = z.infer<typeof changePlanSchema>;

export const changeWebsiteSchema = z.object({
  status: z.enum(WEBSITE_STATUSES),
});
export type ChangeWebsiteInput = z.infer<typeof changeWebsiteSchema>;
