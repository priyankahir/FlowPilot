import { Badge, type BadgeProps } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatPrice } from "@/lib/format";
import type { ReactNode } from "react";
import type { Payment } from "./billing.service";

const STATUS: Record<
  Payment["status"],
  { label: string; variant: BadgeProps["variant"] }
> = {
  paid: { label: "Paid", variant: "success" },
  created: { label: "Not completed", variant: "neutral" },
  cancelled: { label: "Cancelled", variant: "neutral" },
};

type PaymentTableProps<TPayment> = {
  payments: TPayment[];
  /** Adds a column for whose payment it is. */
  renderUser?: (payment: TPayment) => ReactNode;
};

const PaymentTable = <TPayment extends Payment>({
  payments,
  renderUser,
}: PaymentTableProps<TPayment>) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Date</TableHead>
        {renderUser && <TableHead className="w-[30%]">User</TableHead>}
        <TableHead>Plan</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="text-right">Amount</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {payments.map((payment) => {
        const status = STATUS[payment.status];
        return (
          <TableRow key={payment.id}>
            <TableCell className="@max-xl:order-4 @max-xl:text-xs @max-xl:text-(--text-secondary)">
              {formatDate(payment.createdAt)}
            </TableCell>
            {renderUser && (
              <TableCell className="@max-xl:order-1 @max-xl:col-span-2 @max-xl:mb-1">
                {renderUser(payment)}
              </TableCell>
            )}
            <TableCell className="capitalize @max-xl:order-2 @max-xl:font-medium">
              {payment.plan}
            </TableCell>
            <TableCell className="@max-xl:order-5 @max-xl:justify-self-end">
              <Badge variant={status.variant}>{status.label}</Badge>
            </TableCell>
            <TableCell className="text-right font-medium @max-xl:order-3">
              {formatPrice(payment.amount, payment.currency)}
            </TableCell>
          </TableRow>
        );
      })}
    </TableBody>
  </Table>
);

export default PaymentTable;
