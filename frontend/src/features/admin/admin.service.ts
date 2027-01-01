import type { Audit } from "@/features/audits/audits.service";
import { isRunning } from "@/features/audits/audits.service";
import type { CurrentUser } from "@/features/auth/auth.service";
import type { Payment, PlanId } from "@/features/billing/billing.service";
import type { Website } from "@/features/websites/websites.service";
import { apiClient } from "@/lib/apiClient";
import type { ApiResponse, Page } from "@/types/api.types";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type Query,
} from "@tanstack/react-query";

type Totals = {
  newUsers: number;
  /** In minor units. */
  revenue: number;
  payments: number;
  completed: number;
  failed: number;
};
export type Day = { date: string } & Totals;

export type Stats = {
  currency: string;
  users: {
    total: number;
    active: number;
    deactivated: number;
    admins: number;
  };
  plans: {
    id: PlanId;
    users: number;
    purchases: number;
    /** In minor units. */
    revenue: number;
  }[];
  websites: { total: number; active: number };
  queue: { waiting: number; running: number };
  days: Day[];
  current: Totals;
  previous: Totals;
};

export type AdminUser = CurrentUser & {
  isActive: boolean;
  createdAt: string;
  isInvited: boolean;
  /** Null for admins, who have every feature without one. */
  planId: PlanId | null;
  websiteCount: number;
  lastSeenAt: string | null;
};

export type AdminUserDetails = AdminUser & {
  currentPeriodEnd: string | null;
  paid: { amount: number; currency: string };
};

type UserSession = {
  userAgent: string | null;
  signedInAt: string;
  lastUsedAt: string;
};

export type Person = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
};
type Owned = { user: Person };

export type AdminWebsite = Website & Owned;
export type AdminAudit = Audit &
  Owned & { website: { name: string; url: string } };
type AdminPayment = Payment & Owned;

export type AdminAction = Owned & {
  id: string;
  action:
    | "user_invited"
    | "user_activated"
    | "user_deactivated"
    | "admin_added"
    | "admin_removed"
    | "plan_changed"
    | "user_signed_out"
    | "website_paused"
    | "website_resumed"
    | "audit_started";
  detail: string | null;
  admin: Person;
  createdAt: string;
};

export type Invitation = { userId: string; url: string; expiresAt: string };

export type NewUser = Pick<CurrentUser, "name" | "email" | "role">;

export type AccessChange =
  { isActive: boolean } | { role: CurrentUser["role"] };
type PlanChange =
  { plan: "free" } | { plan: Exclude<PlanId, "free">; days: number };

const REFRESH_MS = 30_000;
const POLL_RUNNING_MS = 3_000;
const ADMIN_KEY = ["admin"];
const getUserPath = (userId: string) =>
  `/admin/users/${encodeURIComponent(userId)}`;

const useAdminQuery = <T>(
  path: string,
  params: object = {},
  refetchInterval?: number | ((query: Query<T>) => number | false),
) =>
  useQuery<T>({
    queryKey: [...ADMIN_KEY, path, params],
    queryFn: async ({ signal }) =>
      (await apiClient.get<ApiResponse<T>>(path, { params, signal })).data.data,
    // Only between the pages of one list, never from one user to the next.
    placeholderData: (previous, query) =>
      query?.queryKey[1] === path ? previous : undefined,
    refetchInterval,
  });

export const useStats = () =>
  useAdminQuery<Stats>("/admin/stats", {}, REFRESH_MS);

export const useUsers = (filters: object) =>
  useAdminQuery<Page<AdminUser>>("/admin/users", filters);

export const useUser = (userId: string) =>
  useAdminQuery<AdminUserDetails>(getUserPath(userId));

export const useUserSessions = (userId: string) =>
  useAdminQuery<UserSession[]>(`${getUserPath(userId)}/sessions`);

export const useUserWebsites = (userId: string, page: number) =>
  useAdminQuery<Page<Website>>(`${getUserPath(userId)}/websites`, { page });

export const useUserPayments = (userId: string, page: number) =>
  useAdminQuery<Page<Payment>>(`${getUserPath(userId)}/payments`, { page });

export const useAllWebsites = (filters: object) =>
  useAdminQuery<Page<AdminWebsite>>("/admin/websites", filters);

export const useAllAudits = (filters: object) =>
  useAdminQuery<Page<AdminAudit>>("/admin/audits", filters, ({ state }) =>
    state.data?.results.some(isRunning) ? POLL_RUNNING_MS : REFRESH_MS,
  );

export const useAllPayments = (filters: object) =>
  useAdminQuery<Page<AdminPayment>>("/admin/payments", filters);

export const useActivity = (filters: object) =>
  useAdminQuery<Page<AdminAction>>("/admin/activity", filters);

/** Also renews after an error, which often means that something had changed already. */
const useAdminMutation = <TInput, TResult>(
  send: (input: TInput) => Promise<TResult>,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ADMIN_KEY }),
  });
};

type ForUser<T> = T & { userId: string };

const requestInvitation = async (path: string, body?: NewUser) =>
  (await apiClient.post<ApiResponse<Invitation>>(path, body)).data.data;

export const useInviteUser = () =>
  useAdminMutation((user: NewUser) => requestInvitation("/admin/users", user));

export const useRenewInvitation = () =>
  useAdminMutation((userId: string) =>
    requestInvitation(`${getUserPath(userId)}/invitation`),
  );

export const useChangeAccess = () =>
  useAdminMutation(({ userId, ...change }: ForUser<AccessChange>) =>
    apiClient.patch(getUserPath(userId), change),
  );

export const useChangePlan = () =>
  useAdminMutation(({ userId, ...change }: ForUser<PlanChange>) =>
    apiClient.put(`${getUserPath(userId)}/plan`, change),
  );

export const useSignOutUser = () =>
  useAdminMutation((userId: string) =>
    apiClient.post(`${getUserPath(userId)}/sign-out`),
  );

const getWebsitePath = (websiteId: string) =>
  `/admin/websites/${encodeURIComponent(websiteId)}`;

export const useChangeWebsite = (websiteId: string) =>
  useAdminMutation((status: Website["status"]) =>
    apiClient.patch(getWebsitePath(websiteId), { status }),
  );

export const useStartAudit = (websiteId: string) =>
  useAdminMutation(() => apiClient.post(`${getWebsitePath(websiteId)}/audits`));
