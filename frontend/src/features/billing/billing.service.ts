import { WEBSITES_KEY } from "@/features/websites/websites.service";
import { apiClient } from "@/lib/apiClient";
import type { ApiResponse, Page } from "@/types/api.types";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export type PlanId = "free" | "pro" | "business";

export type Plan = {
  id: PlanId;
  name: string;
  /** In minor units, for one period. */
  price: number;
  maxWebsites: number | null;
  minAuditIntervalMinutes: number;
  hasAiRecommendations: boolean;
  aiQuestionsPerDay: number;
  hasPriorityProcessing: boolean;
};

/** How payments are taken: at Razorpay, or without an account there by a simulation. */
type CheckoutSettings =
  { provider: "razorpay"; keyId: string } | { provider: "simulated" };

export type PlanCatalogue = {
  currency: string;
  periodDays: number;
  plans: Plan[];
  checkout: CheckoutSettings;
};

export type Subscription = {
  plan: Plan;
  currentPeriodEnd: string | null;
};

export type Payment = {
  id: string;
  orderId: string;
  plan: PlanId;
  /** In minor units. */
  amount: number;
  currency: string;
  status: "created" | "paid" | "cancelled";
  createdAt: string;
};

/** The signed proof that an order was paid. Only the API can check it. */
export type PaymentConfirmation = {
  orderId: string;
  paymentId: string;
  signature: string;
};

export const PLANS_KEY = ["plans"];
const SUBSCRIPTION_KEY = ["subscription"];
const PAYMENTS_KEY = ["payments"];

export const usePlans = () =>
  useQuery({
    queryKey: PLANS_KEY,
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
    onSuccess: (subscription) => {
      queryClient.setQueryData(SUBSCRIPTION_KEY, subscription);
      return queryClient.invalidateQueries({ queryKey: WEBSITES_KEY });
    },
    onError: () =>
      queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_KEY }),
  });
};

export const usePayments = (page: number) =>
  useQuery({
    queryKey: [...PAYMENTS_KEY, page],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<ApiResponse<Page<Payment>>>("/payments", {
          params: { page },
          signal,
        })
      ).data.data,
    placeholderData: keepPreviousData,
  });

export const simulatePayment = async (
  { orderId }: Payment,
  outcome: "success" | "failure",
): Promise<PaymentConfirmation> =>
  (
    await apiClient.post<ApiResponse<PaymentConfirmation>>(
      "/payments/simulated-checkout",
      { orderId, outcome },
    )
  ).data.data;

type PaymentRequest = {
  plan: PlanId;
  payOrder: (order: Payment) => Promise<PaymentConfirmation>;
};

async function pay({ plan, payOrder }: PaymentRequest): Promise<Subscription> {
  const order = await apiClient.post<ApiResponse<Payment>>("/payments/orders", {
    plan,
  });
  const confirmation = await payOrder(order.data.data);
  const result = await apiClient.post<ApiResponse<Subscription>>(
    "/payments/verify",
    confirmation,
  );
  return result.data.data;
}

export const usePayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: pay,
    // Also after an error: the webhook may have activated the plan regardless.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_KEY }),
        queryClient.invalidateQueries({ queryKey: PAYMENTS_KEY }),
        queryClient.invalidateQueries({ queryKey: WEBSITES_KEY }),
      ]),
  });
};
