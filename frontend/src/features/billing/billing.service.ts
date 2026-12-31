import { apiClient } from "@/lib/apiClient";
import type { ApiResponse } from "@/types/api.types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type PlanId = "free" | "pro" | "business";

export type Plan = {
  id: PlanId;
  name: string;
  /** In minor units, for one period. */
  price: number;
  /** Null means unlimited. */
  maxWebsites: number | null;
  minAuditIntervalMinutes: number;
  hasAiRecommendations: boolean;
  hasPriorityProcessing: boolean;
};

/** Plans are ordered from lowest to highest. */
export type PlanCatalogue = {
  currency: string;
  periodDays: number;
  plans: Plan[];
};

export type Subscription = {
  plan: Plan;
  /** Null on Free, which does not end. */
  currentPeriodEnd: string | null;
};

const SUBSCRIPTION_KEY = ["subscription"];

export const usePlans = () =>
  useQuery({
    queryKey: ["plans"],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<ApiResponse<PlanCatalogue>>(
          "/subscriptions/plans",
          { signal },
        )
      ).data.data,
  });

export const useSubscription = () =>
  useQuery({
    queryKey: SUBSCRIPTION_KEY,
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<ApiResponse<Subscription>>("/subscriptions/me", {
          signal,
        })
      ).data.data,
  });

export const useDowngrade = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (plan: PlanId) =>
      (
        await apiClient.post<ApiResponse<Subscription>>(
          "/subscriptions/me/downgrade",
          { plan },
        )
      ).data.data,
    onSuccess: (subscription) =>
      queryClient.setQueryData(SUBSCRIPTION_KEY, subscription),
    // A refusal means the plan shown here is out of date.
    onError: () =>
      queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_KEY }),
  });
};
