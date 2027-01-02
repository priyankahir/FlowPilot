"use client";

import CardMessage from "@/components/common/CardMessage";
import PagedList from "@/components/common/PagedList";
import PageHeading from "@/components/common/PageHeading";
import { Card } from "@/components/ui/card";
import PaymentTable from "@/features/billing/PaymentTable";
import { Receipt } from "lucide-react";
import { useAllPayments } from "./admin.service";
import FilterTabs from "./FilterTabs";
import PersonCell from "./PersonCell";
import { useListFilters } from "./useListFilters";

const FILTERS = { status: ["paid", "created", "cancelled"] } as const;
const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "created", label: "Not completed" },
  { value: "cancelled", label: "Cancelled" },
] as const;

const AllPayments = () => {
  const { filters, setFilters } = useListFilters(FILTERS);
  return (
    <>
      <PageHeading
        title="All payments"
        description="Every order, the newest first. Payments run in test mode, so no money has moved."
      />
      <Card className="overflow-hidden p-0">
        <FilterTabs
          label="Status"
          options={STATUS_OPTIONS}
          value={filters.status}
          onChange={(status) => setFilters({ status })}
        />
        <PagedList
          itemName="payment"
          query={useAllPayments(filters)}
          onPageChange={(page) => setFilters({ page })}
          skeletonRows={8}
          empty={
            <CardMessage icon={Receipt} title="No payments here">
              There is no payment with this status.
            </CardMessage>
          }
        >
          {(payments) => (
            <PaymentTable
              payments={payments}
              renderUser={({ user }) => <PersonCell user={user} />}
            />
          )}
        </PagedList>
      </Card>
    </>
  );
};

export default AllPayments;
