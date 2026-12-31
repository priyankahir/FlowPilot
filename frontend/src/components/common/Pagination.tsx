import { Button } from "@/components/ui/button";

type PaginationProps = {
  /** Names the list for screen readers, such as "Payment pages". */
  label: string;
  page: number;
  totalPages: number;
  isBusy: boolean;
  onChange: (page: number) => void;
};

/** Hidden while everything fits on one page. */
const Pagination = ({
  label,
  page,
  totalPages,
  isBusy,
  onChange,
}: PaginationProps) =>
  totalPages <= 1 ? null : (
    <nav
      aria-label={label}
      className="flex items-center justify-between gap-4 text-sm"
    >
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1 || isBusy}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </Button>
      <span className="text-(--text-secondary)">
        Page {page} of {totalPages}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={page >= totalPages || isBusy}
        onClick={() => onChange(page + 1)}
      >
        Next
      </Button>
    </nav>
  );

export default Pagination;
