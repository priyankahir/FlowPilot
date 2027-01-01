import { formatInterval } from "@/lib/format";
import type { Plan } from "./billing.service";

export type PlanFeature = { label: string; isIncluded: boolean };

export const getPlanFeatures = (plan: Plan): PlanFeature[] => [
  {
    label:
      plan.maxWebsites === null
        ? "Unlimited websites"
        : `${plan.maxWebsites} ${plan.maxWebsites === 1 ? "website" : "websites"}`,
    isIncluded: true,
  },
  {
    label: `Audits up to every ${formatInterval(plan.minAuditIntervalMinutes)}`,
    isIncluded: true,
  },
  { label: "Audit reports", isIncluded: true },
  { label: "AI recommendations", isIncluded: plan.hasAiRecommendations },
  {
    label:
      plan.aiQuestionsPerDay > 0
        ? `${plan.aiQuestionsPerDay} questions to the AI per day`
        : "Questions to the AI",
    isIncluded: plan.aiQuestionsPerDay > 0,
  },
  { label: "Priority processing", isIncluded: plan.hasPriorityProcessing },
];
