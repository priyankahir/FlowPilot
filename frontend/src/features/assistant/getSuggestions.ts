import type { Report } from "@/features/audits/audits.service";
import { CATEGORY_LABELS } from "@/features/audits/labels";

const GOOD_SCORE = 90;

/** Questions that fit this report, for a start. */
export function getSuggestions(
  { categoryScores, issues }: Report,
  hasPreviousAudit: boolean,
): string[] {
  const [weakest] = [...categoryScores].sort((a, b) => a.score - b.score);
  return [
    ...(issues.length > 0 ? ["What should I fix first, and why?"] : []),
    ...(weakest && weakest.score < GOOD_SCORE
      ? [
          `Why is the ${CATEGORY_LABELS[weakest.category]} score only ${weakest.score}?`,
        ]
      : []),
    ...(hasPreviousAudit ? ["What changed since the last audit?"] : []),
    "Explain this report in simple words",
  ];
}
