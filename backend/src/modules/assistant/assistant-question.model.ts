import mongoose, { type HydratedDocument, Schema, type Types } from "mongoose";

export type AssistantQuestion = {
  auditRunId: Types.ObjectId;
  websiteId: Types.ObjectId;
  userId: Types.ObjectId;
  question: string;
  answer: string;
  /** Ids of the checks that the answer is about. */
  checks: string[];
  followUps: string[];
  provider: string;
  modelName: string;
  inputTokens: number;
  outputTokens: number;
  createdAt: Date;
};

export type AssistantQuestionDocument = HydratedDocument<AssistantQuestion>;

const reference = (ref: string) => ({
  type: Schema.Types.ObjectId,
  ref,
  required: true,
});
const text = { type: String, required: true };

const assistantQuestionSchema = new Schema<AssistantQuestion>(
  {
    auditRunId: reference("AuditRun"),
    websiteId: reference("Website"),
    userId: reference("User"),
    question: text,
    answer: text,
    checks: [String],
    followUps: [String],
    provider: text,
    modelName: text,
    inputTokens: Number,
    outputTokens: Number,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

assistantQuestionSchema.index({ auditRunId: 1, createdAt: -1 });
assistantQuestionSchema.index({ websiteId: 1 });

export const AssistantQuestionModel = mongoose.model<AssistantQuestion>(
  "AssistantQuestion",
  assistantQuestionSchema,
  "aiQuestions",
);
