import { z } from "zod";
import { parseWebsiteUrl } from "./website-url.js";
import { AUDIT_INTERVALS, WEBSITE_STATUSES } from "./website.model.js";

const address = z
  .string()
  .trim()
  .max(2_000, "This address is too long")
  .transform((value, ctx) => {
    const parsed = parseWebsiteUrl(value);
    if (parsed) return parsed;
    ctx.addIssue("Enter the address of a public website, such as example.com");
    return z.NEVER;
  });
const name = z.string().trim().max(100, "Use at most 100 characters");
const auditIntervalMinutes = z.literal(AUDIT_INTERVALS, "Choose an interval");

export const addWebsiteSchema = z.object({
  url: address,
  /** The hostname is used when this is empty. */
  name: name.default(""),
  auditIntervalMinutes,
});

/** The address cannot change, because past audits belong to it. */
export const updateWebsiteSchema = z.object({
  name: name.min(1, "Enter a name").optional(),
  auditIntervalMinutes: auditIntervalMinutes.optional(),
  status: z.enum(WEBSITE_STATUSES).optional(),
});

export type AddWebsiteInput = z.infer<typeof addWebsiteSchema>;
export type UpdateWebsiteInput = z.infer<typeof updateWebsiteSchema>;
