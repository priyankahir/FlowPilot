import type { CurrentUser } from "@/features/auth/auth.service";
import type { Payment, PlanId } from "@/features/billing/billing.service";
import type { Website } from "@/features/websites/websites.service";
import { apiClient } from "@/lib/apiClient";
import type { ApiResponse, Page } from "@/types/api.types";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export type AuditDay = { date: string; completed: number; failed: number };

export type AuditFailure = {
  id: string;
  website: { name: string; url: string };
  user: { id: string; name: string };
  reason: string | null;
  failedAt: string;
};

export type Stats = {
  /** For new users and revenue. */
  periodDays: number;
  users: { total: number; new: number; deactivated: number };
  plans: { id: PlanId; users: number }[];
  /** In minor units. */
  revenue: { amount: number; currency: string; payments: number };
  websites: { total: number; active: number };
  audits: {
    waiting: number;
    running: number;
    /** Days in UTC, today last. */
    days: AuditDay[];
    latestFailures: AuditFailure[];
  };
};

export type AdminUser = CurrentUser & {
  isActive: boolean;
  createdAt: string;
  planId: PlanId;
  websiteCount: number;
};

export type AdminUserDetails = AdminUser & {
  /** Null on Free, which does not end. */
  currentPeriodEnd: string | null;
  paid: { amount: number; currency: string };
};

export type UserFilters = {
  search: string;
  plan: PlanId | "";
  status: "active" | "deactivated" | "";
  page: number;
};

type AccessChange = { isActive: boolean } | { role: CurrentUser["role"] };

const REFRESH_MS = 30_000;
const ADMIN_KEY = ["admin"];
const USERS_KEY = [...ADMIN_KEY, "users"];
const getUserKey = (userId: string) => [...ADMIN_KEY, "user", userId];
const getPath = (userId: string) =>
  `/admin/users/${encodeURIComponent(userId)}`;

export const useStats = () =>
  useQuery({
    queryKey: [...ADMIN_KEY, "stats"],
    queryFn: async ({ signal }) =>
      (await apiClient.get<ApiResponse<Stats>>("/admin/stats", { signal })).data
        .data,
    refetchInterval: REFRESH_MS,
  });

export const useUsers = (filters: UserFilters) =>
  useQuery({
    queryKey: [...USERS_KEY, filters],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<ApiResponse<Page<AdminUser>>>("/admin/users", {
          params: filters,
          signal,
        })
      ).data.data,
    placeholderData: keepPreviousData,
  });

export const useUser = (userId: string) =>
  useQuery({
    queryKey: getUserKey(userId),
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<ApiResponse<AdminUserDetails>>(getPath(userId), {
          signal,
        })
      ).data.data,
  });

const useUserItems = <TItem>(
  userId: string,
  kind: "websites" | "payments",
  page: number,
) =>
  useQuery({
    queryKey: [...getUserKey(userId), kind, page],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<ApiResponse<Page<TItem>>>(
          `${getPath(userId)}/${kind}`,
          { params: { page }, signal },
        )
      ).data.data,
    placeholderData: keepPreviousData,
  });

export const useUserWebsites = (userId: string, page: number) =>
  useUserItems<Website>(userId, "websites", page);

export const useUserPayments = (userId: string, page: number) =>
  useUserItems<Payment>(userId, "payments", page);

export const useChangeAccess = (userId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (change: AccessChange) =>
      (
        await apiClient.patch<ApiResponse<AdminUserDetails>>(
          getPath(userId),
          change,
        )
      ).data.data,
    onSuccess: (user) => {
      queryClient.setQueryData(getUserKey(userId), user);
      return queryClient.invalidateQueries({ queryKey: USERS_KEY });
    },
  });
};
