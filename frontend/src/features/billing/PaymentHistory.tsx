"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { usePayments, type Payment } from "./billing.service";

const STATUS: Record<Payment["status"], { label: string; className: string }> =
  {
    paid: {
      label: "Paid",
      className: "bg-(--success-bg) text-(--success-text)",
    },
    created: {
      label: "Not completed",
      className: "bg-(--bg-surface-hover) text-(--text-secondary)",
    },
    cancelled: {
      label: "Cancelled",
      className: "bg-(--bg-surface-hover) text-(--text-secondary)",
    },
  };

const PaymentTable = ({ payments }: { payments: Payment[] }) => (
  <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
    <table className="w-full text-left text-sm">
      <thead className="text-(--text-secondary)">
        <tr className="border-b border-(--border-default)">
          <th className="py-2.5 pr-4 font-medium">Date</th>
          <th className="py-2.5 pr-4 font-medium">Plan</th>
          <th className="py-2.5 pr-4 text-right font-medium">Amount</th>
          <th className="py-2.5 text-right font-medium">Status</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-(--border-muted)">
        {payments.map((payment) => {
          const status = STATUS[payment.status];
          return (
            <tr key={payment.id}>
              <td className="py-3 pr-4">{formatDate(payment.createdAt)}</td>
              <td className="py-3 pr-4 capitalize">{payment.plan}</td>
              <td className="py-3 pr-4 text-right whitespace-nowrap">
                {formatPrice(payment.amount, payment.currency)}
              </td>
              <td className="py-3 text-right">
                <span
                  className={cn(
                    "rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap",
                    status.className,
                  )}
                >
                  {status.label}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

const PaymentHistory = () => {
  const [page, setPage] = useState(1);
  const { data, error, isFetching, refetch } = usePayments(page);

  return (
    <Card className="mt-6 space-y-4">
      <h2 className="font-semibold">Payment history</h2>
      {data ? (
        data.total === 0 ? (
          <p className="text-sm text-(--text-secondary)">No payments yet.</p>
        ) : (
          <PaymentTable payments={data.results} />
        )
      ) : error ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p role="alert" className="text-sm text-(--rejected-icon)">
            {getApiErrorMessage(error)}
          </p>
          <Button
            variant="outline"
            isLoading={isFetching}
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        <Skeleton className="h-24" />
      )}
      {data && data.totalPages > 1 && (
        <nav
          aria-label="Payment pages"
          className="flex items-center justify-between gap-4 text-sm"
        >
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || isFetching}
            onClick={() => setPage(page - 1)}
          >
            Newer
          </Button>
          <span className="text-(--text-secondary)">
            Page {data.page} of {data.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= data.totalPages || isFetching}
            onClick={() => setPage(page + 1)}
          >
            Older
          </Button>
        </nav>
      )}
    </Card>
  );
};

export default PaymentHistory;
