import { Button } from "@/components/ui/button";
import { CardFooter } from "@/components/ui/card";

type PaginationProps = {
  /** Names the list for screen readers, such as "Payment pages". */
  label: string;
  page: number;
  totalPages: number;
  isBusy: boolean;
  onChange: (page: number) => void;
};

/** The footer of a card with a table. Hidden while everything fits on one page. */
const Pagination = ({
  label,
  page,
  totalPages,
  isBusy,
  onChange,
}: PaginationProps) =>
  totalPages <= 1 ? null : (
    <CardFooter>
      <nav
        aria-label={label}
        className="flex items-center justify-between gap-4"
      >
        <p className="text-(--text-secondary) tabular-nums">
          Page {page} of {totalPages}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || isBusy}
            onClick={() => onChange(page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || isBusy}
            onClick={() => onChange(page + 1)}
          >
            Next
          </Button>
        </div>
      </nav>
    </CardFooter>
  );

export default Pagination;
