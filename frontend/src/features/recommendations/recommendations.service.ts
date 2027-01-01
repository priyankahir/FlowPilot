import type { Category, Severity } from "@/features/audits/audits.service";
import { apiClient } from "@/lib/apiClient";
import type { ApiResponse } from "@/types/api.types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type Fix = {
  page: string;
  kind:
    | "title"
    | "meta-description"
    | "main-heading"
    | "image-alt"
    | "structured-data"
    | "robots-txt"
    | "html";
  before?: string;
  after: string;
};

export type Recommendation = {
  id: string;
  title: string;
  category: Exclude<Category, "technical"> | "content";
  priority: Exclude<Severity, "critical">;
  effort: "small" | "medium" | "large";
  problem: string;
  explanation: string;
  suggestedImprovement: string;
  steps: string[];
  expectedBenefit: string;
  affectedPage: string;
  fixes: Fix[];
  isDone: boolean;
  scoreGain: number;
};

export type Recommendations = {
  availability: "available" | "not_in_plan" | "not_configured";
  status: "pending" | "processing" | "completed" | "failed" | null;
  failureReason: string | null;
  retryAt: string | null;
  rewritesLeft: number;
  summary: string | null;
  scoreGain: number;
  items: Recommendation[];
};

const POLL_MS = 3_000;
const getKey = (auditId: string) => ["recommendations", auditId];
const getPath = (auditId: string) =>
  `/recommendations/${encodeURIComponent(auditId)}`;

export const isInProgress = ({
  status,
}: Pick<Recommendations, "status">): boolean =>
  status === "pending" || status === "processing";

export const useRecommendations = (auditId: string) =>
  useQuery({
    queryKey: getKey(auditId),
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<ApiResponse<Recommendations>>(getPath(auditId), {
          signal,
        })
      ).data.data,
    refetchInterval: ({ state: { data } }) =>
      data && isInProgress(data) ? POLL_MS : false,
  });

export const useRequestRecommendations = (
  auditId: string,
  action: "start" | "rewrite" = "start",
) => {
  const queryClient = useQueryClient();
  const path = getPath(auditId) + (action === "rewrite" ? "/rewrite" : "");
  return useMutation({
    mutationFn: async () =>
      (await apiClient.post<ApiResponse<Recommendations>>(path)).data.data,
    onSuccess: (data) => queryClient.setQueryData(getKey(auditId), data),
    onError: () => queryClient.invalidateQueries({ queryKey: getKey(auditId) }),
  });
};

export const useMarkRecommendation = (auditId: string) => {
  const queryClient = useQueryClient();
  const queryKey = getKey(auditId);
  return useMutation({
    mutationFn: ({ id, isDone }: Pick<Recommendation, "id" | "isDone">) =>
      apiClient.patch(`${getPath(auditId)}/items/${encodeURIComponent(id)}`, {
        isDone,
      }),
    onMutate: async ({ id, isDone }) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<Recommendations>(
        queryKey,
        (data) =>
          data && {
            ...data,
            items: data.items.map((item) =>
              item.id === id ? { ...item, isDone } : item,
            ),
          },
      );
    },
    onError: () => queryClient.invalidateQueries({ queryKey }),
  });
};
