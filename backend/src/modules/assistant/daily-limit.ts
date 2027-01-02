import mongoose, { Schema, type Types } from "mongoose";
import { isDuplicateKeyError } from "../../database/isDuplicateKeyError.js";

const DAY_SECONDS = 24 * 60 * 60;

/** Counted apart from the questions, so that clearing a conversation gives none back. */
type DailyUsage = { userId: Types.ObjectId; day: Date; questions: number };

const dailyUsageSchema = new Schema<DailyUsage>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  day: { type: Date, required: true },
  questions: { type: Number, required: true },
});
dailyUsageSchema.index({ userId: 1, day: 1 }, { unique: true });
dailyUsageSchema.index({ day: 1 }, { expireAfterSeconds: 2 * DAY_SECONDS });

const DailyUsageModel = mongoose.model<DailyUsage>(
  "AssistantUsage",
  dailyUsageSchema,
  "aiUsage",
);

/** A day starts at midnight UTC, for everyone at the same moment. */
const getToday = () => new Date(new Date().setUTCHours(0, 0, 0, 0));

export const getResetTime = () =>
  new Date(getToday().getTime() + DAY_SECONDS * 1_000);

export async function getQuestionsLeft(
  userId: string,
  limit: number,
): Promise<number> {
  const usage = await DailyUsageModel.findOne({ userId, day: getToday() });
  return Math.max(0, limit - (usage?.questions ?? 0));
}

type TakenQuestion = {
  questionsLeft: number;
  /** For the day that it was taken from, also when the next day has begun. */
  giveBack: () => Promise<void>;
};

/**
 * Counts a question before it is asked, in one step, so that questions sent at the same
 * moment cannot exceed the limit. Returns nothing if the limit is reached.
 */
export async function takeQuestion(
  userId: string,
  limit: number,
): Promise<TakenQuestion | undefined> {
  const count = (upsert: boolean) =>
    DailyUsageModel.findOneAndUpdate(
      { userId, day: getToday(), questions: { $lt: limit } },
      { $inc: { questions: 1 } },
      { upsert, returnDocument: "after" },
    );
  const usage = await count(true).catch((error: unknown) => {
    if (!isDuplicateKeyError(error)) throw error;
    // The day exists already: the limit is reached, or another question was faster.
    return count(false);
  });
  if (!usage) return undefined;
  return {
    questionsLeft: limit - usage.questions,
    giveBack: async () => {
      await DailyUsageModel.updateOne(
        { _id: usage._id },
        { $inc: { questions: -1 } },
      );
    },
  };
}
