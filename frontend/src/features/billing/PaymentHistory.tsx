"use client";

import CardMessage from "@/components/common/CardMessage";
import PagedCard from "@/components/common/PagedCard";
import { Receipt } from "lucide-react";
import { useState } from "react";
import { usePayments } from "./billing.service";
import PaymentTable from "./PaymentTable";

const PaymentHistory = () => {
  const [page, setPage] = useState(1);
  return (
    <PagedCard
      title="Payment history"
      itemName="payment"
      query={usePayments(page)}
      onPageChange={setPage}
      empty={
        <CardMessage icon={Receipt} title="No payments yet" titleAs="h3">
          They are listed here once you choose a paid plan.
        </CardMessage>
      }
    >
      {(payments) => <PaymentTable payments={payments} hasReceipts />}
    </PagedCard>
  );
};

export default PaymentHistory;
