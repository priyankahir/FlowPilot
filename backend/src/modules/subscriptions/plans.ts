export const PAID_PLAN_IDS = ["pro", "business"] as const;
/** Ordered from lowest to highest. */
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
  hasPriorityProcessing: boolean;
};

export const CURRENCY = "INR";
export const PERIOD_DAYS = 30;

/** The only place where plan limits are defined. */
export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    maxWebsites: 1,
    minAuditIntervalMinutes: 24 * 60,
    hasAiRecommendations: false,
    hasPriorityProcessing: false,
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 999_00,
    maxWebsites: 10,
    minAuditIntervalMinutes: 60,
    hasAiRecommendations: true,
    hasPriorityProcessing: false,
  },
  business: {
    id: "business",
    name: "Business",
    price: 2_999_00,
    maxWebsites: null,
    minAuditIntervalMinutes: 15,
    hasAiRecommendations: true,
    hasPriorityProcessing: true,
  },
};

export const getPlansAbove = (planId: PlanId): PaidPlanId[] =>
  PAID_PLAN_IDS.filter((id) => PLAN_IDS.indexOf(id) > PLAN_IDS.indexOf(planId));

export const getPlansBelow = (planId: PlanId): PlanId[] =>
  PLAN_IDS.slice(0, PLAN_IDS.indexOf(planId));
