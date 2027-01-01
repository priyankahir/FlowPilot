import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";
import { Card } from "./card";

const Skeleton = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    aria-hidden
    className={cn("skeleton-shimmer rounded-md", className)}
    {...props}
  />
);

type CardSkeletonProps = { lines?: number; className?: string };

/** Give it the height of the card that follows. The lines spread over it. */
const CardSkeleton = ({ lines = 5, className }: CardSkeletonProps) => (
  <Card className={cn("flex flex-col justify-between gap-2", className)}>
    <Skeleton className="h-5 w-32 max-w-1/2" />
    {Array.from({ length: lines }, (_, index) => (
      <Skeleton key={index} className="h-3.5 last:w-1/2 even:w-3/4" />
    ))}
  </Card>
);

type TableSkeletonProps = {
  /** Such as "Loading payments". */
  label: string;
  rows: number;
  /** For a table whose rows have only one line on large screens. */
  isCompact?: boolean;
};

/** The head and the first rows of a table, in the same places as the real ones. */
const TableSkeleton = ({ label, rows, isCompact }: TableSkeletonProps) => (
  <div role="status" aria-label={label} className="@container">
    <div className="h-9.5 border-y border-(--border-muted) bg-(--bg-surface-hover) @max-xl:h-px @max-xl:border-b-0" />
    <div className="divide-y divide-(--border-muted)">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className={cn(
            "grid h-16.5 grid-cols-[1fr_auto] items-center gap-6 px-(--card-padding) @xl:grid-cols-[2fr_1fr_1fr] @4xl:grid-cols-[2fr_1fr_1fr_1fr]",
            isCompact ? "@xl:h-11" : "@xl:h-14.5",
          )}
        >
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className={cn("h-3 w-1/2", isCompact && "@xl:hidden")} />
          </div>
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-3.5 w-24 @max-xl:hidden" />
          <Skeleton className="h-3.5 w-28 @max-4xl:hidden" />
        </div>
      ))}
    </div>
  </div>
);

export { CardSkeleton, Skeleton, TableSkeleton };
