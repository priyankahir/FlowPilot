"use client";

import CardMessage from "@/components/common/CardMessage";
import LoadError from "@/components/common/LoadError";
import Pagination from "@/components/common/Pagination";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { TableSkeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatPrice } from "@/lib/format";
import { Receipt } from "lucide-react";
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

const PaymentRow = ({ payment }: { payment: Payment }) => {
  const status = STATUS[payment.status];
  return (
    <TableRow>
      <TableCell className="@max-xl:row-start-2 @max-xl:text-xs @max-xl:text-(--text-secondary)">
        {formatDate(payment.createdAt)}
      </TableCell>
      <TableCell className="capitalize @max-xl:row-start-1 @max-xl:font-medium">
        {payment.plan}
      </TableCell>
      <TableCell className="@max-xl:row-start-2 @max-xl:justify-self-end">
        <Badge variant={status.variant}>{status.label}</Badge>
      </TableCell>
      <TableCell className="text-right font-medium @max-xl:row-start-1">
        {formatPrice(payment.amount, payment.currency)}
      </TableCell>
    </TableRow>
  );
};

const PaymentTable = ({ payments }: { payments: Payment[] }) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Date</TableHead>
        <TableHead>Plan</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="text-right">Amount</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {payments.map((payment) => (
        <PaymentRow key={payment.id} payment={payment} />
      ))}
    </TableBody>
  </Table>
);

const PaymentHistory = () => {
  const [page, setPage] = useState(1);
  const { data, error, isFetching, refetch } = usePayments(page);

  const renderPayments = () => {
    if (data) {
      return data.total === 0 ? (
        <div className="px-(--card-padding) pb-(--card-padding)">
          <CardMessage icon={Receipt} title="No payments yet" titleAs="h3">
            They are listed here once you choose a paid plan.
          </CardMessage>
        </div>
      ) : (
        <>
          <PaymentTable payments={data.results} />
          <Pagination
            label="Payment pages"
            page={data.page}
            totalPages={data.totalPages}
            isBusy={isFetching}
            onChange={setPage}
          />
        </>
      );
    }
    return error ? (
      <div className="px-(--card-padding) pb-(--card-padding)">
        <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
      </div>
    ) : (
      <TableSkeleton label="Loading payments" rows={3} isCompact />
    );
  };

  return (
    <Card className="overflow-hidden p-0">
      <CardHeader title="Payment history" className="p-(--card-padding) pb-4" />
      {renderPayments()}
    </Card>
  );
};

export default PaymentHistory;
