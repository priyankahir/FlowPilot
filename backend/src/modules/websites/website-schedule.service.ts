import type { ClientSession, Types } from "mongoose";
import { ErrorCode } from "../../constants/errorCodes.js";
import { AppError } from "../../utils/AppError.js";
import { type WebsiteDocument, WebsiteModel } from "./website.model.js";

type WebsiteId = string | Types.ObjectId;

export const websiteNotFound = () =>
  new AppError(404, ErrorCode.NOT_FOUND, "Website not found");

export async function getOwnWebsite(
  userId: string,
  websiteId: WebsiteId,
  session: ClientSession | null = null,
): Promise<WebsiteDocument> {
  const website = await WebsiteModel.findOne({
    _id: websiteId,
    userId,
  }).session(session);
  if (!website) throw websiteNotFound();
  return website;
}

export const findDueWebsites = (limit: number): Promise<WebsiteDocument[]> =>
  WebsiteModel.find({
    status: "active",
    // Also matches websites that were added before there were audits.
    nextAuditAt: { $not: { $gt: new Date() } },
  })
    .sort({ nextAuditAt: 1 })
    .limit(limit);

export const findWebsite = (
  websiteId: WebsiteId,
): Promise<WebsiteDocument | null> => WebsiteModel.findById(websiteId);

/** Never earlier than planned already, so a slower worker cannot undo the plan of a faster one. */
export async function planNextAudit(
  websiteId: WebsiteId,
  nextAuditAt: Date,
): Promise<void> {
  await WebsiteModel.updateOne({ _id: websiteId }, { $max: { nextAuditAt } });
}

export async function saveLatestScore(
  websiteId: WebsiteId,
  latestScore: number,
  lastAuditedAt: Date,
  session: ClientSession,
): Promise<void> {
  await WebsiteModel.updateOne(
    { _id: websiteId },
    { latestScore, lastAuditedAt },
    { session },
  );
}
