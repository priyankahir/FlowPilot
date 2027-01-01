"use client";

import LoadError from "@/components/common/LoadError";
import TextLink from "@/components/common/TextLink";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { TableSkeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import { useWebsiteUsage } from "@/features/websites/useWebsiteUsage";
import { AddWebsiteLink, UpgradeLink } from "@/features/websites/WebsiteLinks";
import { useWebsites } from "@/features/websites/websites.service";
import WebsiteTable from "@/features/websites/WebsiteTable";

const VISIBLE_WEBSITES = 8;

/** The websites that were added last. The API sends the newest first. */
const RecentWebsites = () => {
  const { data, error, isFetching, refetch } = useWebsites(1);
  const usage = useWebsiteUsage();

  return (
    <Card className="flex flex-col overflow-hidden p-0">
      <CardHeader
        title="Recent websites"
        action={
          usage &&
          (usage.isFull ? (
            <UpgradeLink size="sm" />
          ) : (
            <AddWebsiteLink size="sm" />
          ))
        }
        className="p-(--card-padding) pb-4"
      />
      {data ? (
        <>
          <WebsiteTable websites={data.results.slice(0, VISIBLE_WEBSITES)} />
          <CardFooter className="mt-auto">
            <TextLink href={RoutePaths.WEBSITES} className="py-2">
              View all websites
            </TextLink>
          </CardFooter>
        </>
      ) : error ? (
        <div className="px-(--card-padding) pb-(--card-padding)">
          <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
        </div>
      ) : (
        <TableSkeleton label="Loading websites" rows={6} />
      )}
    </Card>
  );
};

export default RecentWebsites;
