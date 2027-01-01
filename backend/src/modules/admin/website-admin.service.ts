import type { QueryFilter } from "mongoose";
import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { toSearchPattern } from "../../utils/searchPattern.js";
import { type Page, type PageQuery, toPage } from "../../utils/pagination.js";
import { type PublicRun, startManualAudit } from "../audits/audit.service.js";
import { isActiveUser } from "../users/user.service.js";
import { findWebsite } from "../websites/website-schedule.service.js";
import {
  type Website,
  type WebsiteDocument,
  WebsiteModel,
} from "../websites/website.model.js";
import {
  type PublicWebsite,
  toPublicWebsite,
  updateWebsite,
} from "../websites/website.service.js";
import { recordAction } from "./admin-action.service.js";
import type { ChangeWebsiteInput, WebsiteFilter } from "./admin.validation.js";
import { findPeople, type Person } from "./find-people.js";

export type AdminWebsite = PublicWebsite & { user: Person };

export async function listAllWebsites(
  { search, status }: WebsiteFilter,
  query: PageQuery,
): Promise<Page<AdminWebsite>> {
  const filter: QueryFilter<Website> = {};
  if (status) filter.status = status;
  if (search) {
    const pattern = toSearchPattern(search);
    filter.$or = [{ name: pattern }, { url: pattern }];
  }
  const [websites, total] = await Promise.all([
    WebsiteModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize),
    WebsiteModel.countDocuments(filter),
  ]);
  const personOf = await findPeople(websites.map(({ userId }) => userId));
  const results = websites.map((website) => ({
    ...toPublicWebsite(website),
    user: personOf(website.userId),
  }));
  return toPage(results, total, query);
}

/** Nothing runs for a deactivated account, so nothing can be started for it either. */
async function findUsableWebsite(websiteId: string): Promise<WebsiteDocument> {
  const website = await findWebsite(websiteId);
  if (!website) {
    throw new AppError(404, ErrorCode.NOT_FOUND, "Website not found");
  }
  if (!(await isActiveUser(website.userId.toString()))) {
    throw new AppError(
      409,
      ErrorCode.ACCOUNT_DEACTIVATED,
      "The account of the owner is deactivated",
    );
  }
  return website;
}

/** The limits of the owner's plan still count when a website is resumed. */
export async function changeWebsite(
  adminId: string,
  websiteId: string,
  { status }: ChangeWebsiteInput,
): Promise<PublicWebsite> {
  const before = await findUsableWebsite(websiteId);
  const userId = before.userId.toString();
  const website = await updateWebsite(userId, websiteId, { status });
  if (before.status !== status) {
    await recordAction({
      adminId,
      userId,
      action: status === "active" ? "website_resumed" : "website_paused",
      detail: website.name,
    });
  }
  return website;
}

/** Does not wait for the interval of the plan, so a failure can be looked into at once. */
export async function auditWebsite(
  adminId: string,
  websiteId: string,
): Promise<PublicRun> {
  const website = await findUsableWebsite(websiteId);
  const run = await startManualAudit(website);
  await recordAction({
    adminId,
    userId: website.userId.toString(),
    action: "audit_started",
    detail: website.name,
  });
  return run;
}
