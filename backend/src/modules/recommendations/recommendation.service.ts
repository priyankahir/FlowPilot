import type { Types } from "mongoose";
import { ErrorCode } from "../../constants/errorCodes.js";
import { isDuplicateKeyError } from "../../database/isDuplicateKeyError.js";
import { AppError } from "../../utils/AppError.js";
import { findDetailedReport, getOwnRun } from "../audits/audit.service.js";
import { getScoreGain } from "../audits/engine/score-site.js";
import { queueRecommendations } from "./recommendation-queue.js";
import {
  type Recommendation,
  type RecommendationItem,
  type RecommendationSet,
  type RecommendationSetDocument,
  RecommendationSetModel,
} from "./recommendation.model.js";
import { type Availability, getAvailability } from "./start-recommendations.js";

const MAX_REWRITES = 3;

type PublicRecommendation = Recommendation & {
  id: string;
  isDone: boolean;
  scoreGain: number;
};

export type PublicRecommendations = {
  availability: Availability;
  status: RecommendationSet["status"] | null;
  failureReason: string | null;
  retryAt: Date | null;
  rewritesLeft: number;
  summary: string | null;
  scoreGain: number;
  items: PublicRecommendation[];
};

type ReportChecks = Parameters<typeof getScoreGain>[0];

function toPublic(
  set: RecommendationSetDocument | null,
  availability: Availability,
  checks: ReportChecks = [],
): PublicRecommendations {
  const gainOf = (solved: string[]) =>
    solved.length > 0 ? getScoreGain(checks, solved) : 0;
  const { items = [] } = set?.toObject() ?? {};

  return {
    availability,
    status: set?.status ?? null,
    failureReason: set?.failureReason ?? null,
    retryAt: set?.status === "pending" && set.attempts > 0 ? set.dueAt : null,
    rewritesLeft: MAX_REWRITES - (set?.rewrites ?? 0),
    summary: set?.summary ?? null,
    scoreGain: gainOf(items.flatMap((item) => item.checks)),
    items: items.map(({ _id, ...item }) => ({
      ...item,
      id: _id.toString(),
      scoreGain: gainOf(item.checks),
    })),
  };
}

export async function getRecommendations(
  userId: string,
  auditId: string,
): Promise<PublicRecommendations> {
  const run = await getOwnRun(userId, auditId);
  const [set, availability, report] = await Promise.all([
    RecommendationSetModel.findOne({ auditRunId: run._id }),
    getAvailability(userId),
    findDetailedReport(run._id),
  ]);
  return toPublic(set, availability, report?.checks);
}

/** What the AI suggested for an audit. Empty until it is written. */
export async function findRecommendationItems(
  auditRunId: Types.ObjectId,
): Promise<RecommendationItem[]> {
  const set = await RecommendationSetModel.findOne({ auditRunId }).lean();
  return set?.items ?? [];
}

async function assertAvailable(userId: string): Promise<void> {
  const availability = await getAvailability(userId);
  if (availability === "not_configured") {
    throw new AppError(
      503,
      ErrorCode.AI_UNAVAILABLE,
      "AI recommendations are not available at the moment",
    );
  }
  if (availability === "not_in_plan") {
    throw new AppError(
      403,
      ErrorCode.PLAN_LIMIT_REACHED,
      "Your plan does not include AI recommendations",
    );
  }
}

const startAgain = () => ({
  $set: { status: "pending" as const, attempts: 0, dueAt: new Date() },
  $unset: { failureReason: 1 as const },
});

export async function requestRecommendations(
  userId: string,
  auditId: string,
): Promise<PublicRecommendations> {
  const run = await getOwnRun(userId, auditId);
  await assertAvailable(userId);
  const report = await findDetailedReport(run._id);
  if (!report?.issues.length) {
    throw new AppError(
      409,
      ErrorCode.NOTHING_TO_IMPROVE,
      "This audit has no problems to write recommendations for",
    );
  }

  try {
    // Inserts a new set, or starts a failed one again. For any other state the
    // unique index refuses the insert.
    const set = await RecommendationSetModel.findOneAndUpdate(
      { auditRunId: run._id, status: "failed" },
      {
        ...startAgain(),
        $setOnInsert: { websiteId: run.websiteId, userId: run.userId },
      },
      { upsert: true, returnDocument: "after" },
    );
    await queueRecommendations(set);
    return toPublic(set, "available", report.checks);
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    throw new AppError(
      409,
      ErrorCode.RECOMMENDATIONS_EXIST,
      "The recommendations for this audit are ready or on their way",
    );
  }
}

export async function rewriteRecommendations(
  userId: string,
  auditId: string,
): Promise<PublicRecommendations> {
  const run = await getOwnRun(userId, auditId);
  await assertAvailable(userId);
  const set = await RecommendationSetModel.findOneAndUpdate(
    {
      auditRunId: run._id,
      status: "completed",
      rewrites: { $lt: MAX_REWRITES },
    },
    { ...startAgain(), $inc: { rewrites: 1 } },
    { returnDocument: "after" },
  );
  if (!set) {
    throw new AppError(
      409,
      ErrorCode.REWRITE_NOT_ALLOWED,
      `The recommendations of an audit can be rewritten ${MAX_REWRITES} times, once they are ready`,
    );
  }
  await queueRecommendations(set);
  const report = await findDetailedReport(run._id);
  return toPublic(set, "available", report?.checks);
}

export async function markRecommendation(
  userId: string,
  auditId: string,
  itemId: string,
  isDone: boolean,
): Promise<PublicRecommendations> {
  const run = await getOwnRun(userId, auditId);
  const { matchedCount } = await RecommendationSetModel.updateOne(
    { auditRunId: run._id, "items._id": itemId },
    { $set: { "items.$.isDone": isDone } },
  );
  if (matchedCount === 0) {
    throw new AppError(
      404,
      ErrorCode.NOT_FOUND,
      "This recommendation does not exist any more",
    );
  }
  return getRecommendations(userId, auditId);
}
