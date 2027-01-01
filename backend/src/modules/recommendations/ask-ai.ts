import { logger } from "../../config/logger.js";
import type {
  AiAnswer,
  AiProvider,
} from "../../integrations/ai/ai-provider.js";
import type { DetailedReport } from "../audits/audit.service.js";
import { buildCorrection, buildInput, INSTRUCTIONS } from "./prompt.js";
import { type Answer, createAnswerSchema, readAnswer } from "./read-answer.js";
import type { RecommendationItem } from "./recommendation.model.js";

const MAX_LISTED_PROBLEMS = 12;

export type AiResult = Answer & Omit<AiAnswer, "output">;

const isBetter = (next: Answer, first: Answer) =>
  next.recommendations.length > 0 &&
  next.recommendations.length >= first.recommendations.length &&
  next.problems.length < first.problems.length;

/**
 * Asks for recommendations and checks them. If something breaks the rules, the AI gets
 * one chance to correct it. What is still wrong after that is left out.
 */
export async function askForRecommendations(
  ai: AiProvider,
  report: DetailedReport,
  earlier?: RecommendationItem[],
): Promise<AiResult> {
  const input = buildInput(report, earlier);
  const request = {
    instructions: INSTRUCTIONS,
    schema: createAnswerSchema(report),
  };
  const { output, ...first } = await ai.generate({ ...request, input });
  const answer = readAnswer(output, report);
  if (answer.problems.length === 0) return { ...first, ...answer };

  const problems = answer.problems.slice(0, MAX_LISTED_PROBLEMS);
  try {
    const second = await ai.generate({
      ...request,
      input: buildCorrection(input, output, problems),
    });
    const corrected = readAnswer(second.output, report);
    logger.info(
      { before: problems, after: corrected.problems },
      "AI corrected its answer",
    );
    return {
      model: second.model,
      inputTokens: first.inputTokens + second.inputTokens,
      outputTokens: first.outputTokens + second.outputTokens,
      ...(isBetter(corrected, answer) ? corrected : answer),
    };
  } catch (error) {
    // Without the correction there are fewer suggestions, which is better than none.
    if (answer.recommendations.length === 0) throw error;
    logger.warn({ err: error }, "AI could not correct its answer");
    return { ...first, ...answer };
  }
}
