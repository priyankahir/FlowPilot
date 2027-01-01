import { EFFORT_LABELS, FIX_LABELS, formatPoints, isCode } from "./labels";
import type {
  Fix,
  Recommendation,
  Recommendations,
} from "./recommendations.service";

const formatFix = (fix: Fix): string => {
  const name = `**${FIX_LABELS[fix.kind]}** for ${fix.page}`;
  return isCode(fix)
    ? `${name}\n\n\`\`\`\n${fix.after}\n\`\`\``
    : `${name}\n\n> ${fix.after}`;
};

const formatItem = (item: Recommendation, index: number): string =>
  [
    `## ${index + 1}. ${item.title}`,
    [
      `Priority: ${item.priority}`,
      EFFORT_LABELS[item.effort],
      ...(item.scoreGain > 0 ? [formatPoints(item.scoreGain)] : []),
    ].join(" · "),
    `${item.problem} ${item.explanation}`,
    item.suggestedImprovement,
    item.steps
      .map((step) => `- [${item.isDone ? "x" : " "}] ${step}`)
      .join("\n"),
    ...item.fixes.map(formatFix),
  ]
    .filter(Boolean)
    .join("\n\n");

/** Markdown, for a ticket or for a message to the person who changes the website. */
export const formatPlan = ({
  summary,
  items,
}: Pick<Recommendations, "summary" | "items">): string =>
  ["# Website action plan", summary, ...items.map(formatItem)]
    .filter(Boolean)
    .join("\n\n");
