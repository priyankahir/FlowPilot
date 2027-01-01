"use client";

import CardMessage from "@/components/common/CardMessage";
import PagedCard from "@/components/common/PagedCard";
import PaymentTable from "@/features/billing/PaymentTable";
import { Receipt } from "lucide-react";
import { useState } from "react";
import { useUserPayments } from "./admin.service";

const UserPayments = ({ userId }: { userId: string }) => {
  const [page, setPage] = useState(1);
  return (
    <PagedCard
      title="Payments"
      itemName="payment"
      query={useUserPayments(userId, page)}
      onPageChange={setPage}
      empty={
        <CardMessage icon={Receipt} title="No payments" titleAs="h3">
          This user has not chosen a paid plan.
        </CardMessage>
      }
    >
      {(payments) => <PaymentTable payments={payments} />}
    </PagedCard>
  );
};

export default UserPayments;
