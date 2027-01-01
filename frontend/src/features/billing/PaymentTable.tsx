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
import type { Payment } from "./billing.service";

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

export default PaymentTable;
