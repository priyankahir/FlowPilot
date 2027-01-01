import { TableSkeleton } from "@/components/ui/skeleton";
import type { Page } from "@/types/api.types";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import LoadError from "./LoadError";
import Pagination from "./Pagination";

export type PagedListProps<TItem> = {
  /** In the singular, such as "payment". Names the parts for screen readers. */
  itemName: string;
  query: UseQueryResult<Page<TItem>>;
  onPageChange: (page: number) => void;
  /** A CardMessage for when there is nothing to list. */
  empty: ReactNode;
  /** While the first page is loading. */
  skeletonRows?: number;
  children: (items: TItem[]) => ReactNode;
};

/** A table that the API sends in pages, in all of its states. Belongs in a card with `p-0`. */
const PagedList = <TItem,>({
  itemName,
  query: { data, error, isFetching, isPlaceholderData, refetch },
  onPageChange,
  empty,
  skeletonRows = 3,
  children,
}: PagedListProps<TItem>) => {
  if (data && data.total > 0) {
    return (
      <div
        aria-busy={isPlaceholderData}
        className="transition-opacity aria-busy:opacity-60"
      >
        {children(data.results)}
        <Pagination
          label={`Pages of ${itemName}s`}
          page={data.page}
          totalPages={data.totalPages}
          isBusy={isPlaceholderData}
          onChange={onPageChange}
        />
      </div>
    );
  }
  if (!data && !error) {
    return (
      <TableSkeleton
        label={`Loading ${itemName}s`}
        rows={skeletonRows}
        isCompact={skeletonRows === 3}
      />
    );
  }
  return (
    <div className="p-(--card-padding) pt-0">
      {data
        ? empty
        : error && (
            <LoadError
              error={error}
              onRetry={refetch}
              isRetrying={isFetching}
            />
          )}
    </div>
  );
};

export default PagedList;
