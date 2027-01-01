import type { Types } from "mongoose";
import { logger } from "../../config/logger.js";
import { AiError, type AiProvider } from "../../integrations/ai/ai-provider.js";
import { aiProvider } from "../../integrations/ai/index.js";
import { getRetryDelay } from "../../utils/retryDelay.js";
import {
  type DetailedReport,
  findDetailedReport,
} from "../audits/audit.service.js";
import { askForRecommendations } from "./ask-ai.js";
import { hashProblems } from "./prompt.js";
import { queueRecommendations } from "./recommendation-queue.js";
import {
  type Recommendation,
  type RecommendationSet,
  type RecommendationSetDocument,
  RecommendationSetModel,
} from "./recommendation.model.js";

const BATCH_SIZE = 200;
const MAX_ATTEMPTS = 3;
/** A model that misses the schema twice will probably miss it again. */
const MAX_UNUSABLE_ANSWERS = 2;
/** Longer than an attempt can take, so work this old has lost its worker. */
export const STUCK_AFTER_MS = 5 * 60_000;

const BUSY = "The AI service is busy or cannot be reached.";
const UNUSABLE = "The AI service gave an answer that could not be used.";
const OUR_SIDE = "Something went wrong on our side.";

/** Matches as long as no one else has taken the work over, or deleted it. */
const stillOwned = (set: RecommendationSetDocument) => ({
  _id: set._id,
  status: "processing" as const,
  attempts: set.attempts,
});

async function failAttempt(
  set: RecommendationSetDocument,
  failureReason: string,
  {
    canRetry,
    retryAfterMs = 0,
  }: { canRetry: boolean; retryAfterMs?: number | undefined },
): Promise<void> {
  const delay = Math.max(getRetryDelay(set.attempts), retryAfterMs);
  const updated = await RecommendationSetModel.findOneAndUpdate(
    stillOwned(set),
    canRetry && set.attempts < MAX_ATTEMPTS
      ? {
          status: "pending",
          failureReason,
          dueAt: new Date(Date.now() + delay),
        }
      : { status: "failed", failureReason },
    { returnDocument: "after" },
  );
  if (updated?.status === "pending") await queueRecommendations(updated);
}

async function handleError(
  set: RecommendationSetDocument,
  error: unknown,
): Promise<void> {
  // A wrong key or model needs attention. A busy service does not.
  const isTemporary = error instanceof AiError && error.isTemporary;
  logger[isTemporary ? "warn" : "error"](
    { err: error, setId: set.id },
    "Recommendations failed",
  );
  await failAttempt(set, isTemporary ? BUSY : OUR_SIDE, {
    canRetry: isTemporary,
    retryAfterMs: error instanceof AiError ? error.retryAfterMs : undefined,
  });
}

type Result = Pick<RecommendationSet, "summary" | "provider" | "modelName"> &
  Partial<Pick<RecommendationSet, "inputTokens" | "outputTokens">> & {
    items: Recommendation[];
  };

/**
 * What was written for an earlier audit of this website with the same problems. Nothing
 * is marked as done, because the new audit still found everything.
 */
async function findEarlier(
  websiteId: Types.ObjectId,
  problemsHash: string,
): Promise<Result | null> {
  const earlier = await RecommendationSetModel.findOne({
    websiteId,
    problemsHash,
    status: "completed",
  })
    .sort({ _id: -1 })
    .select("-_id summary items provider modelName")
    .lean<Result>();
  return (
    earlier && {
      ...earlier,
      items: earlier.items.map((item) => ({ ...item, isDone: false })),
    }
  );
}

async function write(
  ai: AiProvider,
  set: RecommendationSetDocument,
  report: DetailedReport,
): Promise<Result> {
  const { summary, recommendations, problems, model, ...tokens } =
    await askForRecommendations(ai, report, set.items);
  logger.info(
    {
      setId: set.id,
      model,
      ...tokens,
      count: recommendations.length,
      leftOut: problems,
    },
    "AI answered",
  );
  return {
    summary,
    items: recommendations,
    provider: ai.name,
    modelName: model,
    ...tokens,
  };
}

/** Performs one attempt. Calling it again for the same attempt does nothing. */
export async function generateRecommendations(
  setId: string,
  attempt: number,
): Promise<void> {
  const set = await RecommendationSetModel.findOneAndUpdate(
    { _id: setId, status: "pending", attempts: attempt - 1 },
    {
      $set: { status: "processing", startedAt: new Date() },
      $inc: { attempts: 1 },
    },
    { returnDocument: "after" },
  );
  if (!set) return;

  try {
    if (!aiProvider) throw new AiError("There is no API key", false);
    const report = await findDetailedReport(set.auditRunId);
    if (!report) return; // Deleted in the meantime, together with this set.

    // A website that did not change keeps its recommendations without a new request,
    // unless the owner asked for another version.
    const problemsHash = hashProblems(report);
    const earlier =
      set.rewrites === 0
        ? await findEarlier(set.websiteId, problemsHash)
        : null;
    const result = earlier ?? (await write(aiProvider, set, report));
    if (result.items.length === 0) {
      await failAttempt(set, UNUSABLE, {
        canRetry: set.attempts < MAX_UNUSABLE_ANSWERS,
      });
      return;
    }
    await RecommendationSetModel.updateOne(stillOwned(set), {
      $set: { status: "completed", problemsHash, ...result },
      $unset: { failureReason: 1 },
    });
  } catch (error) {
    await handleError(set, error);
  }
}

/** Brings back work whose worker stopped, and work that never reached the queue. */
export async function recoverRecommendations(): Promise<void> {
  const stuckSince = new Date(Date.now() - STUCK_AFTER_MS);

  const abandoned = await RecommendationSetModel.find({
    status: "processing",
    startedAt: { $lt: stuckSince },
  }).limit(BATCH_SIZE);
  for (const set of abandoned) {
    await failAttempt(set, OUR_SIDE, { canRetry: true });
  }

  const unqueued = await RecommendationSetModel.find({
    status: "pending",
    dueAt: { $lt: stuckSince },
  }).limit(BATCH_SIZE);
  for (const set of unqueued) await queueRecommendations(set);
}
