import { apiClient } from "@/lib/apiClient";
import type { ApiResponse, Page } from "@/types/api.types";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export type Website = {
  id: string;
  name: string;
  url: string;
  status: "active" | "paused";
  isPausedByPlan: boolean;
  auditIntervalMinutes: number;
  createdAt: string;
  nextAuditAt: string | null;
  latestScore: number | null;
  lastAuditedAt: string | null;
};

export const WEBSITES_KEY = ["websites"];
const LIST_KEY = [...WEBSITES_KEY, "list"];
const getDetailKey = (id: string) => [...WEBSITES_KEY, "detail", id];

export const useWebsites = (page: number) =>
  useQuery({
    queryKey: [...LIST_KEY, page],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<ApiResponse<Page<Website>>>("/websites", {
          params: { page },
          signal,
        })
      ).data.data,
    placeholderData: keepPreviousData,
  });

export const useWebsite = (id: string) =>
  useQuery({
    queryKey: getDetailKey(id),
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<ApiResponse<Website>>(
          `/websites/${encodeURIComponent(id)}`,
          { signal },
        )
      ).data.data,
  });

const useStoreWebsite = () => {
  const queryClient = useQueryClient();
  return (website: Website) => {
    queryClient.setQueryData(getDetailKey(website.id), website);
    return queryClient.invalidateQueries({ queryKey: LIST_KEY });
  };
};

type NewWebsite = Pick<Website, "url" | "name" | "auditIntervalMinutes">;

export const useAddWebsite = () => {
  const storeWebsite = useStoreWebsite();
  return useMutation({
    mutationFn: async (values: NewWebsite) =>
      (await apiClient.post<ApiResponse<Website>>("/websites", values)).data
        .data,
    onSuccess: storeWebsite,
  });
};

type WebsiteChanges = Partial<
  Pick<Website, "name" | "auditIntervalMinutes" | "status">
>;

export const useUpdateWebsite = (id: string) => {
  const storeWebsite = useStoreWebsite();
  return useMutation({
    mutationFn: async (changes: WebsiteChanges) =>
      (await apiClient.patch<ApiResponse<Website>>(`/websites/${id}`, changes))
        .data.data,
    onSuccess: storeWebsite,
  });
};

export const useDeleteWebsite = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await apiClient.delete(`/websites/${id}`);
    },
    // The open page still shows the website, so it is not loaded again here.
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: WEBSITES_KEY,
        refetchType: "none",
      }),
  });
};
