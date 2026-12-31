"use client";

import LoadError from "@/components/common/LoadError";
import Pagination from "@/components/common/Pagination";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatPrice } from "@/lib/format";
import { useState } from "react";
import { usePayments, type Payment } from "./billing.service";

const STATUS: Record<
  Payment["status"],
  { label: string; variant: BadgeProps["variant"] }
> = {
  paid: { label: "Paid", variant: "success" },
  created: { label: "Not completed", variant: "neutral" },
  cancelled: { label: "Cancelled", variant: "neutral" },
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
                <Badge variant={status.variant}>{status.label}</Badge>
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
        <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
      ) : (
        <Skeleton className="h-24" />
      )}
      {data && (
        <Pagination
          label="Payment pages"
          page={data.page}
          totalPages={data.totalPages}
          isBusy={isFetching}
          onChange={setPage}
        />
      )}
    </Card>
  );
};

export default PaymentHistory;
