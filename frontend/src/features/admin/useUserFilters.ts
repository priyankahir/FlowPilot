import { RoutePaths } from "@/constants/routePaths";
import { useRouter, useSearchParams } from "next/navigation";
import type { UserFilters } from "./admin.service";

const PLANS = ["free", "pro", "business"] as const;
const STATUSES = ["active", "deactivated"] as const;

const pick = <T extends string>(values: readonly T[], value: string | null) =>
  values.find((allowed) => allowed === value) ?? "";

/** In the address bar, so that the list is the same after a look at one user. */
export const useUserFilters = () => {
  const router = useRouter();
  const params = useSearchParams();
  const filters: UserFilters = {
    search: params.get("search") ?? "",
    plan: pick(PLANS, params.get("plan")),
    status: pick(STATUSES, params.get("status")),
    page: Math.max(1, Math.trunc(Number(params.get("page"))) || 1),
  };

  /** Another filter starts at the first page again. */
  const setFilters = (changes: Partial<UserFilters>) => {
    const next = { ...filters, page: 1, ...changes };
    const query = new URLSearchParams(
      Object.entries(next)
        .filter(([key, value]) => value && !(key === "page" && value === 1))
        .map(([key, value]) => [key, String(value)]),
    ).toString();
    router.replace(RoutePaths.ADMIN_USERS + (query && `?${query}`), {
      scroll: false,
    });
  };

  return { filters, setFilters };
};
