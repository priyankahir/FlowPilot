import type { ClientSession, Types } from "mongoose";
import { aiProvider } from "../../integrations/ai/index.js";
import { getEntitlements } from "../subscriptions/entitlement.service.js";
import {
  type RecommendationSetDocument,
  RecommendationSetModel,
} from "./recommendation.model.js";

export type Availability = "available" | "not_in_plan" | "not_configured";

/** Whether new recommendations can be written for a user. */
export async function getAvailability(userId: string): Promise<Availability> {
  if (!aiProvider) return "not_configured";
  const { plan } = await getEntitlements(userId);
  return plan.hasAiRecommendations ? "available" : "not_in_plan";
}

/** Stored together with the report, and queued by the caller once both are saved. */
export async function createRecommendations(
  {
    _id: auditRunId,
    websiteId,
    userId,
  }: { _id: Types.ObjectId; websiteId: Types.ObjectId; userId: Types.ObjectId },
  session: ClientSession,
): Promise<RecommendationSetDocument | undefined> {
  const [set] = await RecommendationSetModel.create(
    [{ auditRunId, websiteId, userId, dueAt: new Date() }],
    { session },
  );
  return set;
}

export async function deleteRecommendations(
  websiteId: string,
  session: ClientSession,
): Promise<void> {
  await RecommendationSetModel.deleteMany({ websiteId }, { session });
}
