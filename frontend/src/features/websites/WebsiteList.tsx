"use client";

import CardMessage from "@/components/common/CardMessage";
import LoadError from "@/components/common/LoadError";
import PageHeading from "@/components/common/PageHeading";
import Pagination from "@/components/common/Pagination";
import { Card } from "@/components/ui/card";
import { Meter } from "@/components/ui/meter";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";
import { Globe } from "lucide-react";
import { useState } from "react";
import { useWebsiteUsage } from "./useWebsiteUsage";
import { AddWebsiteLink, UpgradeLink } from "./WebsiteLinks";
import { useWebsites } from "./websites.service";
import WebsiteTable from "./WebsiteTable";

const PlanRoom = () => {
  const usage = useWebsiteUsage();
  if (!usage) return <Skeleton className="h-5 w-56" />;

  const { total, limit, planName, isFull } = usage;
  return limit === null ? (
    <p className="font-medium">
      {total} added, with no limit on the {planName} plan.
    </p>
  ) : (
    <>
      <p className="font-medium">
        {total} of {limit} on the {planName} plan.
      </p>
      <Meter
        label="Websites used"
        value={total}
        max={limit}
        className="w-full sm:w-64"
      />
      {isFull && <UpgradeLink size="sm" className="sm:ml-auto" />}
    </>
  );
};

const WebsiteList = () => {
  const [page, setPage] = useState(1);
  const { data, error, isFetching, refetch } = useWebsites(page);
  const usage = useWebsiteUsage();

  const renderList = () => {
    if (data?.total === 0) {
      return (
        <Card>
          <CardMessage
            icon={Globe}
            title="No websites yet"
            action={<AddWebsiteLink />}
          >
            Add the first website that you want to audit.
          </CardMessage>
        </Card>
      );
    }
    if (error && !data) {
      return (
        <Card>
          <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
        </Card>
      );
    }
    return (
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 p-(--card-padding)">
          <PlanRoom />
        </div>
        {data ? (
          <>
            <WebsiteTable websites={data.results} />
            <Pagination
              label="Website pages"
              page={data.page}
              totalPages={data.totalPages}
              isBusy={isFetching}
              onChange={setPage}
            />
          </>
        ) : (
          <TableSkeleton label="Loading websites" rows={6} />
        )}
      </Card>
    );
  };

  return (
    <>
      <PageHeading
        title="Websites"
        description="Audits are not available yet. Your websites and their schedule are saved for them."
        action={data && data.total > 0 && !usage?.isFull && <AddWebsiteLink />}
      />
      {renderList()}
    </>
  );
};

export default WebsiteList;
