import mongoose, { type ClientSession } from "mongoose";
import { ErrorCode } from "../../constants/errorCodes.js";
import { isDuplicateKeyError } from "../../database/isDuplicateKeyError.js";
import { AppError } from "../../utils/AppError.js";
import { type Page, type PageQuery, toPage } from "../../utils/pagination.js";
import { deleteAudits } from "../audits/delete-audits.js";
import { getEntitlements } from "../subscriptions/entitlement.service.js";
import type { Plan } from "../subscriptions/plans.js";
import { applyPlanLimits, changeWebsites } from "./website-limits.service.js";
import { assertReachable } from "./website-reachability.js";
import {
  type Website,
  type WebsiteDocument,
  WebsiteModel,
} from "./website.model.js";
import type {
  AddWebsiteInput,
  UpdateWebsiteInput,
} from "./website.validation.js";

export type PublicWebsite = Pick<
  Website,
  "name" | "url" | "status" | "auditIntervalMinutes" | "createdAt"
> & {
  id: string;
  isPausedByPlan: boolean;
  /** Null while the website is paused. */
  nextAuditAt: Date | null;
  /** Null until the first audit is completed. */
  latestScore: number | null;
  lastAuditedAt: Date | null;
};

export const toPublicWebsite = (website: WebsiteDocument): PublicWebsite => ({
  id: website.id,
  name: website.name,
  url: website.url,
  status: website.status,
  isPausedByPlan: website.pausedByPlan !== undefined,
  auditIntervalMinutes: website.auditIntervalMinutes,
  nextAuditAt: website.status === "active" ? website.nextAuditAt : null,
  latestScore: website.latestScore ?? null,
  lastAuditedAt: website.lastAuditedAt ?? null,
  createdAt: website.createdAt,
});

const websiteNotFound = () =>
  new AppError(404, ErrorCode.NOT_FOUND, "Website not found");

function assertIntervalAllowed(plan: Plan, minutes: number): void {
  if (minutes >= plan.minAuditIntervalMinutes) return;
  const message = `The ${plan.name} plan does not allow audits this often`;
  throw new AppError(403, ErrorCode.PLAN_LIMIT_REACHED, message, {
    auditIntervalMinutes: [message],
  });
}

async function assertRoomFor(
  plan: Plan,
  filter: { userId: string; status?: "active" },
  advice: string,
  session: ClientSession | null = null,
): Promise<void> {
  if (plan.maxWebsites === null) return;
  const count = await WebsiteModel.countDocuments(filter).session(session);
  if (count < plan.maxWebsites) return;
  const allowed = `${plan.maxWebsites} ${filter.status ? "active " : ""}${plan.maxWebsites === 1 ? "website" : "websites"}`;
  throw new AppError(
    403,
    ErrorCode.PLAN_LIMIT_REACHED,
    `The ${plan.name} plan allows ${allowed}. ${advice}`,
  );
}

/** As they are stored. For their owner, use listWebsites. */
export async function readWebsites(
  userId: string,
  query: PageQuery,
): Promise<Page<PublicWebsite>> {
  const [websites, total] = await Promise.all([
    WebsiteModel.find({ userId })
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize),
    WebsiteModel.countDocuments({ userId }),
  ]);
  return toPage(websites.map(toPublicWebsite), total, query);
}

export async function listWebsites(
  userId: string,
  query: PageQuery,
): Promise<Page<PublicWebsite>> {
  await applyPlanLimits(userId);
  return readWebsites(userId, query);
}

export async function getWebsite(
  userId: string,
  websiteId: string,
): Promise<PublicWebsite> {
  await applyPlanLimits(userId);
  const website = await WebsiteModel.findOne({ _id: websiteId, userId });
  if (!website) throw websiteNotFound();
  return toPublicWebsite(website);
}

export async function addWebsite(
  userId: string,
  { url: address, name, auditIntervalMinutes }: AddWebsiteInput,
): Promise<PublicWebsite> {
  const { plan } = await getEntitlements(userId);
  assertIntervalAllowed(plan, auditIntervalMinutes);
  const assertRoom = (session?: ClientSession) =>
    assertRoomFor(
      plan,
      { userId },
      "Upgrade or delete a website first.",
      session,
    );

  // Nobody should wait for a website that there is no room for.
  await assertRoom();
  await assertReachable(address.url);

  try {
    return await changeWebsites(userId, async (session) => {
      // Again, because another request can have taken the last place.
      await assertRoom(session);
      const website = new WebsiteModel({
        userId,
        name: name || address.hostname,
        url: address.url,
        urlKey: address.key,
        auditIntervalMinutes,
      });
      await website.save({ session });
      return toPublicWebsite(website);
    });
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    const message = "You have already added this website";
    throw new AppError(409, ErrorCode.WEBSITE_EXISTS, message, {
      url: [message],
    });
  }
}

export async function updateWebsite(
  userId: string,
  websiteId: string,
  { name, auditIntervalMinutes, status }: UpdateWebsiteInput,
): Promise<PublicWebsite> {
  const { plan } = await getEntitlements(userId);
  if (auditIntervalMinutes) assertIntervalAllowed(plan, auditIntervalMinutes);

  return changeWebsites(userId, async (session) => {
    const website = await WebsiteModel.findOne({
      _id: websiteId,
      userId,
    }).session(session);
    if (!website) throw websiteNotFound();

    if (status === "active" && website.status === "paused") {
      await assertRoomFor(
        plan,
        { userId, status: "active" },
        "Upgrade or pause another website first.",
        session,
      );
    }
    if (name) website.name = name;
    if (auditIntervalMinutes) {
      website.auditIntervalMinutes = auditIntervalMinutes;
      const fromNow = new Date(Date.now() + auditIntervalMinutes * 60_000);
      // A shorter interval counts from now. A longer one starts after the planned audit.
      if (fromNow < website.nextAuditAt) website.nextAuditAt = fromNow;
    }
    if (status) {
      website.status = status;
      // From here on the state is the user's choice, not the plan's.
      website.pausedByPlan = undefined;
    }
    await website.save({ session });
    return toPublicWebsite(website);
  });
}

/** Also deletes its audits. */
export async function deleteWebsite(
  userId: string,
  websiteId: string,
): Promise<void> {
  await mongoose.connection.transaction(async (session) => {
    const { deletedCount } = await WebsiteModel.deleteOne(
      { _id: websiteId, userId },
      { session },
    );
    if (deletedCount === 0) throw websiteNotFound();
    await deleteAudits(websiteId, session);
  });
}
