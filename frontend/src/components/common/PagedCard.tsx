import { Card, CardHeader } from "@/components/ui/card";
import { TableSkeleton } from "@/components/ui/skeleton";
import type { Page } from "@/types/api.types";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import LoadError from "./LoadError";
import Pagination from "./Pagination";

type PagedCardProps<TItem> = {
  title: string;
  /** In the singular, such as "payment". Names the parts for screen readers. */
  itemName: string;
  query: UseQueryResult<Page<TItem>>;
  onPageChange: (page: number) => void;
  /** A CardMessage for when there is nothing to list. */
  empty: ReactNode;
  children: (items: TItem[]) => ReactNode;
};

/** A card with a table that the API sends in pages, in all of its states. */
const PagedCard = <TItem,>({
  title,
  itemName,
  query: { data, error, isFetching, isPlaceholderData, refetch },
  onPageChange,
  empty,
  children,
}: PagedCardProps<TItem>) => {
  const renderContent = () => {
    if (data && data.total > 0) {
      return (
        <>
          {children(data.results)}
          <Pagination
            label={`Pages of ${itemName}s`}
            page={data.page}
            totalPages={data.totalPages}
            isBusy={isPlaceholderData}
            onChange={onPageChange}
          />
        </>
      );
    }
    if (!data && !error) {
      return (
        <TableSkeleton label={`Loading ${itemName}s`} rows={3} isCompact />
      );
    }
    return (
      <div className="px-(--card-padding) pb-(--card-padding)">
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

  return (
    <Card className="overflow-hidden p-0">
      <CardHeader title={title} className="p-(--card-padding) pb-4" />
      {renderContent()}
    </Card>
  );
};

export default PagedCard;
