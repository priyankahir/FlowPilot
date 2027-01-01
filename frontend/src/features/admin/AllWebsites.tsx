"use client";

import CardMessage from "@/components/common/CardMessage";
import PagedList from "@/components/common/PagedList";
import PageHeading from "@/components/common/PageHeading";
import { Card } from "@/components/ui/card";
import { Select, type SelectOption } from "@/components/ui/select";
import { SearchX } from "lucide-react";
import { useAllWebsites } from "./admin.service";
import SearchField from "./SearchField";
import { useListFilters, type ListFilters } from "./useListFilters";
import WebsiteTable from "./WebsiteTable";

const FILTERS = { status: ["active", "paused"] } as const;
type Filters = ListFilters<typeof FILTERS>;

const STATUS_OPTIONS: SelectOption<Filters["status"]>[] = [
  { value: "", label: "Any status" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
];

const AllWebsites = () => {
  const { filters, setFilters } = useListFilters(FILTERS);
  return (
    <>
      <PageHeading
        title="All websites"
        description="Everything that FlowPilot audits, the newest first."
      />
      <Card className="overflow-hidden p-0">
        <div className="grid gap-3 p-(--card-padding) @xl/main:grid-cols-[minmax(0,1fr)_10rem]">
          <SearchField
            label="Search websites"
            placeholder="Search by name or address"
            value={filters.search}
            onChange={(search) => setFilters({ search })}
          />
          <Select
            aria-label="Status"
            searchPlaceholder="Search statuses"
            options={STATUS_OPTIONS}
            value={filters.status}
            onChange={(status) => setFilters({ status })}
          />
        </div>
        <PagedList
          itemName="website"
          query={useAllWebsites(filters)}
          onPageChange={(page) => setFilters({ page })}
          skeletonRows={8}
          empty={
            <CardMessage icon={SearchX} title="No websites found">
              Try another name or status.
            </CardMessage>
          }
        >
          {(websites) => <WebsiteTable websites={websites} />}
        </PagedList>
      </Card>
    </>
  );
};

export default AllWebsites;
