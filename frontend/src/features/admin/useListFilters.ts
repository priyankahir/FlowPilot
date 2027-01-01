import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Options = Record<string, readonly string[]>;
type Choices<TOptions extends Options> = {
  [Key in keyof TOptions]: TOptions[Key][number] | "";
};
export type ListFilters<TOptions extends Options> = Choices<TOptions> & {
  search: string;
  page: number;
};

/**
 * The filters of a list are in the address bar, so that it is the same after a look at
 * one entry. `options` holds the values that each filter can have.
 */
export const useListFilters = <const TOptions extends Options>(
  options: TOptions,
) => {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const choices = Object.fromEntries(
    Object.entries(options).map(([key, values]) => {
      const value = params.get(key) ?? "";
      return [key, values.includes(value) ? value : ""];
    }),
  ) as Choices<TOptions>;
  const filters: ListFilters<TOptions> = {
    ...choices,
    search: params.get("search") ?? "",
    page: Math.max(1, Math.trunc(Number(params.get("page"))) || 1),
  };

  /** Another filter starts at the first page again. */
  const setFilters = (changes: Partial<ListFilters<TOptions>>) => {
    const next = { ...filters, page: 1, ...changes };
    const query = new URLSearchParams(
      Object.entries(next)
        .map(([key, value]) => [key, String(value)])
        .filter(([key, value]) => value && `${key}=${value}` !== "page=1"),
    ).toString();
    router.replace(pathname + (query && `?${query}`), { scroll: false });
  };

  return { filters, setFilters };
};
