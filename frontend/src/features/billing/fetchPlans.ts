import { parseServerEnv } from "@/config/env";
import type { ApiResponse } from "@/types/api.types";
import type { PlanCatalogue } from "./billing.service";

const REVALIDATE_SECONDS = 300;
const TIMEOUT_MS = 2000;

/** For server components, so that the plans are part of the page that search engines read. */
export const fetchPlans = async (): Promise<PlanCatalogue> => {
  const { API_ORIGIN } = parseServerEnv(process.env);
  const response = await fetch(`${API_ORIGIN}/api/v1/subscriptions/plans`, {
    next: { revalidate: REVALIDATE_SECONDS },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`The plans could not be loaded (${response.status})`);
  }
  return ((await response.json()) as ApiResponse<PlanCatalogue>).data;
};
