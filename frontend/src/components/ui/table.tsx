import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

/**
 * Put it in a card with `p-0`: the outer cells have the padding of the card, so the
 * text lines up with the title above it.
 *
 * Where there is little room, the head is only read aloud and every row becomes a
 * grid of two columns, in which the cells choose their place with `@max-xl:` classes.
 */
const Table = ({ className, ...props }: ComponentProps<"table">) => (
  <div className="@container">
    <table
      className={cn(
        "w-full table-fixed text-left tabular-nums @max-xl:block",
        className,
      )}
      {...props}
    />
  </div>
);

const TableHeader = ({ className, ...props }: ComponentProps<"thead">) => (
  <thead
    className={cn(
      "border-y border-(--border-muted) bg-(--bg-surface-hover) @max-xl:sr-only",
      className,
    )}
    {...props}
  />
);

const TableHead = ({ className, ...props }: ComponentProps<"th">) => (
  <th
    scope="col"
    className={cn(
      "h-9 px-3 text-xs font-medium whitespace-nowrap text-(--text-secondary-strong) first:pl-(--card-padding) last:pr-(--card-padding)",
      className,
    )}
    {...props}
  />
);

const TableBody = ({ className, ...props }: ComponentProps<"tbody">) => (
  <tbody
    className={cn(
      "divide-y divide-(--border-muted) @max-xl:block @max-xl:border-t @max-xl:border-(--border-muted)",
      className,
    )}
    {...props}
  />
);

/**
 * With `isLink`, the link in the first cell covers the whole row. In a real table row it
 * is placed from its cell and as wide as the table: older versions of Safari cannot place
 * it from the row, and would open the last link wherever the table is clicked.
 */
const TableRow = ({
  className,
  isLink,
  ...props
}: ComponentProps<"tr"> & { isLink?: boolean }) => (
  <tr
    className={cn(
      "@max-xl:grid @max-xl:grid-cols-[minmax(0,1fr)_auto] @max-xl:items-center @max-xl:gap-x-4 @max-xl:px-(--card-padding) @max-xl:py-3",
      isLink &&
        "group transition-colors hover:bg-(--bg-surface-hover) @max-xl:relative @xl:*:first:relative [&_a]:outline-none [&_a]:after:absolute [&_a]:after:inset-0 @xl:[&_a]:after:w-[100cqw] [&_a:focus-visible]:after:outline-2 [&_a:focus-visible]:after:-outline-offset-2 [&_a:focus-visible]:after:outline-(--focus-ring)",
      className,
    )}
    {...props}
  />
);

const TableCell = ({ className, ...props }: ComponentProps<"td">) => (
  <td
    className={cn(
      "@xl:px-3 @xl:py-2.5 @xl:first:pl-(--card-padding) @xl:last:pr-(--card-padding)",
      className,
    )}
    {...props}
  />
);

export { Table, TableBody, TableCell, TableHead, TableHeader, TableRow };
