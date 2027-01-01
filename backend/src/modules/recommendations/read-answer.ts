import { z } from "zod";
import type { DetailedReport } from "../audits/audit.service.js";
import { checkFix } from "./check-fix.js";
import { MAX_FIXES, MAX_RECOMMENDATIONS, MAX_STEPS } from "./prompt.js";
import {
  EFFORTS,
  type Fix,
  FIX_KINDS,
  PRIORITIES,
  type Recommendation,
  RECOMMENDATION_CATEGORIES,
} from "./recommendation.model.js";

const text = (maxLength: number) => z.string().trim().min(1).max(maxLength);

/** Made for one report: only its pages and its problems can be named. */
function createItemSchema({ pages, issues }: DetailedReport) {
  const urls = new Set(pages.map(({ url }) => url));
  return z.object({
    title: text(150),
    category: z.enum(RECOMMENDATION_CATEGORIES),
    priority: z.enum(PRIORITIES),
    effort: z.enum(EFFORTS),
    checks: z.array(z.enum(issues.map(({ check }) => check))),
    problem: text(1_000),
    explanation: text(1_000),
    suggestedImprovement: text(1_500),
    steps: z.array(text(500)).max(MAX_STEPS),
    expectedBenefit: text(1_000),
    affectedPage: z.string().refine((url) => urls.has(url)),
    fixes: z
      .array(
        z.object({
          page: z.string(),
          kind: z.enum(FIX_KINDS),
          text: text(4_000),
        }),
      )
      .max(MAX_FIXES),
  });
}

/**
 * For the AI. Gemini refuses a schema with many limits, so the limits are only in the
 * instructions and in readAnswer().
 */
export const createAnswerSchema = (
  report: DetailedReport,
): Record<string, unknown> =>
  z.toJSONSchema(
    z.object({
      summary: z.string(),
      recommendations: z.array(createItemSchema(report)),
    }),
    {
      override: ({ jsonSchema }) => {
        delete jsonSchema.minLength;
        delete jsonSchema.maxLength;
        delete jsonSchema.maxItems;
      },
    },
  );

export type Answer = {
  summary: string;
  recommendations: Recommendation[];
  /** What was wrong and left out, in words for the AI. */
  problems: string[];
};

/** Search results need to tell two pages apart. */
const isUnique = (fix: Fix, accepted: Fix[]) =>
  (fix.kind !== "title" && fix.kind !== "meta-description") ||
  accepted.every(({ kind, after }) => kind !== fix.kind || after !== fix.after);

/** Keeps what follows the rules. No recommendation at all means a bad answer. */
export function readAnswer(output: unknown, report: DetailedReport): Answer {
  const problems: string[] = [];
  const answer = z
    .object({ summary: text(1_000), recommendations: z.array(z.unknown()) })
    .safeParse(output);
  if (!answer.success) {
    return {
      summary: "",
      recommendations: [],
      problems: ["The answer does not follow the schema."],
    };
  }

  const itemSchema = createItemSchema(report);
  const unsolved = new Set(report.issues.map(({ check }) => check));
  const accepted: Fix[] = [];
  const recommendations = answer.data.recommendations
    .slice(0, MAX_RECOMMENDATIONS)
    .flatMap((candidate, index) => {
      const item = itemSchema.safeParse(candidate);
      if (!item.success) {
        problems.push(
          `Recommendation ${index + 1}: ${item.error.issues[0]?.path.join(".")} is not valid.`,
        );
        return [];
      }
      const fixes: Fix[] = [];
      for (const suggestion of item.data.fixes) {
        const result = checkFix(suggestion, report);
        if ("problem" in result) {
          problems.push(result.problem);
        } else if (!isUnique(result.fix, accepted)) {
          problems.push(
            `The ${result.fix.kind} for ${result.fix.page} is also used for another page.`,
          );
        } else {
          fixes.push(result.fix);
          accepted.push(result.fix);
        }
      }
      // Points are counted once, also if two recommendations name the same problem.
      const checks = item.data.checks.filter((check) => unsolved.delete(check));
      return [{ ...item.data, checks, fixes }];
    });
  if (unsolved.size > 0 && recommendations.length < MAX_RECOMMENDATIONS) {
    problems.push(
      `No recommendation solves these problems: ${[...unsolved].join(", ")}.`,
    );
  }
  return { summary: answer.data.summary, recommendations, problems };
}
