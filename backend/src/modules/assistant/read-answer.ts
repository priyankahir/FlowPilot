import { z } from "zod";
import type { DetailedReport } from "../audits/audit.service.js";
import { MAX_FOLLOW_UPS } from "./prompt.js";

const MAX_ANSWER_LENGTH = 8_000;
const MAX_FOLLOW_UP_LENGTH = 200;

/** The answer comes first, so that it can be shown while the rest is being written. */
export const createAnswerSchema = ({
  checks,
}: DetailedReport): Record<string, unknown> =>
  z.toJSONSchema(
    z.object({
      answer: z.string(),
      checks: z.array(z.enum(checks.map(({ id }) => id))),
      followUps: z.array(z.string()),
    }),
  );

export type Answer = { answer: string; checks: string[]; followUps: string[] };

const outputSchema = z.object({
  answer: z.string().trim().min(1).max(MAX_ANSWER_LENGTH),
  checks: z.array(z.string()).catch([]),
  followUps: z.array(z.string().trim()).catch([]),
});

/** Keeps what fits the report. Returns nothing if there is no answer at all. */
export function readAnswer(
  output: unknown,
  report: DetailedReport,
): Answer | undefined {
  const { data } = outputSchema.safeParse(output);
  return (
    data && {
      answer: data.answer,
      checks: report.checks
        .map(({ id }) => id)
        .filter((id) => data.checks.includes(id)),
      followUps: data.followUps
        .filter(({ length }) => length > 0 && length <= MAX_FOLLOW_UP_LENGTH)
        .slice(0, MAX_FOLLOW_UPS),
    }
  );
}

const ANSWER_START = /^\s*\{\s*"answer"\s*:\s*"/;
/** Up to the end of the JSON string, or to where it is cut off. Half an escape is left out. */
const STRING_CONTENT = /^(?:[^"\\\p{Cc}]|\\(?:["\\/bfnrt]|u[\da-fA-F]{4}))*/u;

/** The text of the answer in JSON that is still arriving. */
export function readPartialAnswer(json: string): string {
  const start = ANSWER_START.exec(json)?.[0];
  if (!start) return "";
  const content = STRING_CONTENT.exec(json.slice(start.length))?.[0] ?? "";
  return JSON.parse(`"${content}"`) as string;
}
