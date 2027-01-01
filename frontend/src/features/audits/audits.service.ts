import { WEBSITES_KEY } from "@/features/websites/websites.service";
import { apiClient } from "@/lib/apiClient";
import type { ApiResponse, Page } from "@/types/api.types";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export type Category = "seo" | "performance" | "accessibility" | "technical";
export type Severity = "critical" | "high" | "medium" | "low";

export type Audit = {
  id: string;
  websiteId: string;
  trigger: "scheduled" | "manual";
  status: "pending" | "processing" | "completed" | "failed";
  attempts: number;
  overallScore: number | null;
  /** Why the last attempt failed, ready to be shown. */
  failureReason: string | null;
  createdAt: string;
  finishedAt: string | null;
  /** Set while a failed attempt waits for the next one. */
  retryAt: string | null;
};

export type Issue = {
  check: string;
  category: Category;
  severity: Severity;
  title: string;
  description: string;
  recommendation: string;
  url: string;
};

export type AuditedPage = {
  url: string;
  /** Missing if the page did not answer. */
  status?: number;
  responseTimeMs?: number;
  sizeBytes?: number;
  title?: string;
  description?: string;
};

export type Report = {
  overallScore: number;
  categoryScores: { category: Category; score: number }[];
  checks: { id: string; category: Category; weight: number; score: number }[];
  /** The most urgent first. */
  issues: Issue[];
  /** The home page first. */
  pages: AuditedPage[];
};

export type AuditDetails = Audit & {
  website: { id: string; name: string; url: string };
  report: Report | null;
};

const AUDITS_KEY = ["audits"];
const getListKey = (websiteId: string) => [...AUDITS_KEY, "list", websiteId];

const getLastFinishedId = (page: Page<Audit>) =>
  page.results.find(({ finishedAt }) => finishedAt)?.id;

const POLL_RUNNING_MS = 3_000;
const POLL_FIRST_MS = 10_000;

export const isRunning = ({ status }: Pick<Audit, "status">): boolean =>
  status === "pending" || status === "processing";

/** The worker finishes audits on its own, so the pages ask until there is a result. */
export const useAudits = (websiteId: string, page: number) => {
  const queryClient = useQueryClient();
  const queryKey = [...getListKey(websiteId), page];

  return useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const before = queryClient.getQueryData<Page<Audit>>(queryKey);
      const { data } = await apiClient.get<ApiResponse<Page<Audit>>>(
        `/websites/${encodeURIComponent(websiteId)}/audits`,
        { params: { page }, signal },
      );
      // A new result also changes the score and the next date of the website.
      if (before && getLastFinishedId(before) !== getLastFinishedId(data.data))
        void queryClient.invalidateQueries({ queryKey: WEBSITES_KEY });
      return data.data;
    },
    placeholderData: keepPreviousData,
    refetchInterval: ({ state: { data } }) => {
      if (data?.total === 0) return POLL_FIRST_MS;
      return data?.results.some(isRunning) ? POLL_RUNNING_MS : false;
    },
  });
};

export const useAudit = (auditId: string) =>
  useQuery({
    queryKey: [...AUDITS_KEY, "detail", auditId],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<ApiResponse<AuditDetails>>(
          `/audits/${encodeURIComponent(auditId)}`,
          { signal },
        )
      ).data.data,
    refetchInterval: ({ state: { data } }) =>
      data && isRunning(data) ? POLL_RUNNING_MS : false,
  });

export const useRequestAudit = (websiteId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (
        await apiClient.post<ApiResponse<Audit>>(
          `/websites/${websiteId}/audits`,
        )
      ).data.data,
    // Also after an error, which often means that an audit is already running.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: getListKey(websiteId) }),
  });
};
