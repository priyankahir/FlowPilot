import { logger } from "../../config/logger.js";
import { ErrorCode } from "../../constants/errorCodes.js";
import {
  AiError,
  type AiMessage,
  type AiProvider,
} from "../../integrations/ai/ai-provider.js";
import { aiProvider } from "../../integrations/ai/index.js";
import { AppError } from "../../utils/AppError.js";
import type { AuditRunDocument } from "../audits/audit-run.model.js";
import {
  type DetailedReport,
  findDetailedReport,
  findPreviousReport,
  getOwnRun,
} from "../audits/audit.service.js";
import { findRecommendationItems } from "../recommendations/recommendation.service.js";
import type { Availability } from "../recommendations/start-recommendations.js";
import { getEntitlements } from "../subscriptions/entitlement.service.js";
import { getOwnWebsite } from "../websites/website-schedule.service.js";
import {
  type AssistantQuestion,
  type AssistantQuestionDocument,
  AssistantQuestionModel,
} from "./assistant-question.model.js";
import {
  getQuestionsLeft,
  getResetTime,
  giveQuestionBack,
  takeQuestion,
} from "./daily-limit.js";
import { addAlphabet, buildInput, INSTRUCTIONS } from "./prompt.js";
import {
  createAnswerSchema,
  readAnswer,
  readPartialAnswer,
} from "./read-answer.js";

const MAX_SHOWN_QUESTIONS = 50;
/** Earlier questions that the AI remembers. */
const MEMORY_LENGTH = 6;

type PublicQuestion = Pick<
  AssistantQuestion,
  "question" | "answer" | "checks" | "followUps" | "createdAt"
> & { id: string };

export type Conversation = {
  availability: Availability;
  questionsPerDay: number;
  questionsLeft: number;
  resetsAt: Date;
  hasPreviousAudit: boolean;
  questions: PublicQuestion[];
};

export type AnsweredQuestion = {
  question: PublicQuestion;
  questionsLeft: number;
};

const toPublic = (entry: AssistantQuestionDocument): PublicQuestion => ({
  id: entry.id,
  question: entry.question,
  answer: entry.answer,
  checks: entry.checks,
  followUps: entry.followUps,
  createdAt: entry.createdAt,
});

async function findLastQuestions(
  auditRunId: AuditRunDocument["_id"],
  count: number,
): Promise<AssistantQuestionDocument[]> {
  const questions = await AssistantQuestionModel.find({ auditRunId })
    .sort({ createdAt: -1 })
    .limit(count);
  return questions.reverse();
}

function getAvailability(questionsPerDay: number): Availability {
  if (!aiProvider) return "not_configured";
  return questionsPerDay > 0 ? "available" : "not_in_plan";
}

export async function getConversation(
  userId: string,
  auditId: string,
): Promise<Conversation> {
  const run = await getOwnRun(userId, auditId);
  const { plan } = await getEntitlements(userId);
  const [questions, questionsLeft, previous] = await Promise.all([
    findLastQuestions(run._id, MAX_SHOWN_QUESTIONS),
    getQuestionsLeft(userId, plan.aiQuestionsPerDay),
    findPreviousReport(run),
  ]);
  return {
    availability: getAvailability(plan.aiQuestionsPerDay),
    questionsPerDay: plan.aiQuestionsPerDay,
    questionsLeft,
    resetsAt: getResetTime(),
    hasPreviousAudit: previous !== null,
    questions: questions.map(toPublic),
  };
}

export async function clearConversation(
  userId: string,
  auditId: string,
): Promise<void> {
  const run = await getOwnRun(userId, auditId);
  await AssistantQuestionModel.deleteMany({ auditRunId: run._id });
}

const aiUnavailable = (message: string) =>
  new AppError(503, ErrorCode.AI_UNAVAILABLE, message);

const describeFailure = ({ retryAfterMs }: AiError) =>
  retryAfterMs
    ? `The AI is busy. Please try again in ${Math.ceil(retryAfterMs / 1_000)} seconds.`
    : "The AI could not answer. Please try again in a moment.";

/** The report, the plan for it and what was said so far, for one more question. */
async function prepareRequest(
  run: AuditRunDocument,
  report: DetailedReport,
  question: string,
) {
  const [website, recommendations, previous, earlier] = await Promise.all([
    getOwnWebsite(run.userId.toString(), run.websiteId),
    findRecommendationItems(run._id),
    findPreviousReport(run),
    findLastQuestions(run._id, MEMORY_LENGTH),
  ]);
  const conversation: AiMessage[] = [
    ...earlier.flatMap((entry): AiMessage[] => [
      { role: "user", text: entry.question },
      { role: "assistant", text: entry.answer },
    ]),
    { role: "user", text: addAlphabet(question) },
  ];
  return {
    instructions: INSTRUCTIONS,
    schema: createAnswerSchema(report),
    input: buildInput({
      website,
      auditedAt: run.finishedAt,
      report,
      recommendations,
      previous,
    }),
    conversation,
  };
}

async function streamAnswer(
  ai: AiProvider,
  run: AuditRunDocument,
  report: DetailedReport,
  question: string,
  onText: (text: string) => void,
) {
  const request = await prepareRequest(run, report, question);
  let shown = "";
  const { output, ...usage } = await ai.stream(request, (json) => {
    const text = readPartialAnswer(json);
    if (text === shown) return;
    shown = text;
    onText(text);
  });
  const answer = readAnswer(output, report);
  if (!answer) throw new AiError("The answer does not follow the schema", true);
  return { ...answer, ...usage };
}

/**
 * Answers a question about a report. While the AI writes, `onText` gets all of the answer
 * so far, so that the AI can also start again. A question without an answer does not count.
 */
export async function askQuestion(
  userId: string,
  auditId: string,
  question: string,
  onText: (text: string) => void,
): Promise<AnsweredQuestion> {
  const run = await getOwnRun(userId, auditId);
  const { plan } = await getEntitlements(userId);
  if (!aiProvider) {
    throw aiUnavailable("The AI is not available at the moment");
  }
  if (plan.aiQuestionsPerDay === 0) {
    throw new AppError(
      403,
      ErrorCode.PLAN_LIMIT_REACHED,
      "Your plan does not include questions to the AI",
    );
  }
  const report = await findDetailedReport(run._id);
  if (!report) {
    throw new AppError(404, ErrorCode.NOT_FOUND, "This audit has no report");
  }
  const questionsLeft = await takeQuestion(userId, plan.aiQuestionsPerDay);
  if (questionsLeft === undefined) {
    throw new AppError(
      429,
      ErrorCode.QUESTION_LIMIT_REACHED,
      `You have asked all ${plan.aiQuestionsPerDay} questions of today`,
    );
  }

  try {
    const { model, ...answer } = await streamAnswer(
      aiProvider,
      run,
      report,
      question,
      onText,
    );
    // The website may have been deleted while the AI was writing.
    await getOwnRun(userId, auditId);
    const entry = await AssistantQuestionModel.create({
      auditRunId: run._id,
      websiteId: run.websiteId,
      userId,
      question,
      ...answer,
      provider: aiProvider.name,
      modelName: model,
    });
    return { question: toPublic(entry), questionsLeft };
  } catch (error) {
    await giveQuestionBack(userId);
    if (!(error instanceof AiError)) throw error;
    logger.warn({ err: error, auditId }, "The AI did not answer a question");
    throw aiUnavailable(describeFailure(error));
  }
}
