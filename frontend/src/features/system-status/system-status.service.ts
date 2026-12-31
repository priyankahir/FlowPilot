import { apiClient } from "@/lib/apiClient";
import type { ApiResponse } from "@/types/api.types";
import { useQuery } from "@tanstack/react-query";

export type SystemHealth = {
  status: "ok" | "degraded";
  database: "up" | "down";
};

export const useSystemHealth = () =>
  useQuery({
    queryKey: ["system-health"],
    queryFn: async ({ signal }) => {
      const { data } = await apiClient.get<ApiResponse<SystemHealth>>(
        "/health",
        {
          signal,
          // 503 still carries a health report, so it is not a failed request.
          validateStatus: (status) => status === 200 || status === 503,
        },
      );
      return data.data;
    },
  });
