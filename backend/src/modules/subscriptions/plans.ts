export const PAID_PLAN_IDS = ["pro", "business"] as const;
export const PLAN_IDS = ["free", ...PAID_PLAN_IDS] as const;
export type PaidPlanId = (typeof PAID_PLAN_IDS)[number];
export type PlanId = (typeof PLAN_IDS)[number];

export type Plan = {
  id: PlanId;
  name: string;
  /** In paise, for one period. */
  price: number;
  /** Null means unlimited. */
  maxWebsites: number | null;
  minAuditIntervalMinutes: number;
  hasAiRecommendations: boolean;
  aiQuestionsPerDay: number;
  hasPriorityProcessing: boolean;
};

export const CURRENCY = "INR";
export const PERIOD_DAYS = 30;

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    maxWebsites: 1,
    minAuditIntervalMinutes: 24 * 60,
    hasAiRecommendations: false,
    aiQuestionsPerDay: 0,
    hasPriorityProcessing: false,
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 999_00,
    maxWebsites: 10,
    minAuditIntervalMinutes: 60,
    hasAiRecommendations: true,
    aiQuestionsPerDay: 20,
    hasPriorityProcessing: false,
  },
  business: {
    id: "business",
    name: "Business",
    price: 2_999_00,
    maxWebsites: null,
    minAuditIntervalMinutes: 15,
    hasAiRecommendations: true,
    aiQuestionsPerDay: 100,
    hasPriorityProcessing: true,
  },
};

/** Admins run the service. They have every feature and never pay. */
export const ADMIN_ACCESS: Plan = { ...PLANS.business, name: "Admin access" };

export const getPlansAbove = (planId: PlanId): PaidPlanId[] =>
  PAID_PLAN_IDS.filter((id) => PLAN_IDS.indexOf(id) > PLAN_IDS.indexOf(planId));

export const getPlansBelow = (planId: PlanId): PlanId[] =>
  PLAN_IDS.slice(0, PLAN_IDS.indexOf(planId));
