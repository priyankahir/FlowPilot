"use client";

import CardMessage from "@/components/common/CardMessage";
import PagedList from "@/components/common/PagedList";
import PageHeading from "@/components/common/PageHeading";
import { Card } from "@/components/ui/card";
import { ScanSearch } from "lucide-react";
import { useAllAudits } from "./admin.service";
import AuditTable from "./AuditTable";
import FilterTabs from "./FilterTabs";
import { useListFilters } from "./useListFilters";

const FILTERS = {
  status: ["failed", "processing", "pending", "completed"],
} as const;
const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "failed", label: "Failed" },
  { value: "processing", label: "Running" },
  { value: "pending", label: "Waiting" },
  { value: "completed", label: "Completed" },
] as const;

const AllAudits = () => {
  const { filters, setFilters } = useListFilters(FILTERS);
  return (
    <>
      <PageHeading
        title="All audits"
        description="The work of the audit worker. Failed audits can be run again."
      />
      <Card className="overflow-hidden p-0">
        <FilterTabs
          label="Status"
          options={STATUS_OPTIONS}
          value={filters.status}
          onChange={(status) => setFilters({ status })}
        />
        <PagedList
          itemName="audit"
          query={useAllAudits(filters)}
          onPageChange={(page) => setFilters({ page })}
          skeletonRows={8}
          empty={
            <CardMessage icon={ScanSearch} title="No audits here">
              There is no audit with this status at the moment.
            </CardMessage>
          }
        >
          {(audits) => <AuditTable audits={audits} />}
        </PagedList>
      </Card>
    </>
  );
};

export default AllAudits;
