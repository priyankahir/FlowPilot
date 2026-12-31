"use client";

import LoadError from "@/components/common/LoadError";
import PageHeading from "@/components/common/PageHeading";
import Pagination from "@/components/common/Pagination";
import TextLink from "@/components/common/TextLink";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getWebsitePath, RoutePaths } from "@/constants/routePaths";
import { useSubscription } from "@/features/billing/billing.service";
import { formatInterval } from "@/lib/format";
import { ChevronRight, Globe, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useWebsites, type Website } from "./websites.service";
import WebsiteStatusBadge from "./WebsiteStatusBadge";

const AddWebsiteLink = () => (
  <Link href={RoutePaths.NEW_WEBSITE} className={buttonVariants()}>
    <Plus className="size-4.5" aria-hidden />
    Add website
  </Link>
);

const WebsiteRow = ({ website }: { website: Website }) => (
  <li>
    <Link
      href={getWebsitePath(website.id)}
      className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-(--bg-surface-hover) focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:outline-none focus-visible:ring-inset sm:px-6"
    >
      <div className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <p className="truncate font-medium">{website.name}</p>
          <p className="truncate text-sm text-(--text-secondary)">
            {website.url}
          </p>
        </div>
        <div className="mt-2 flex shrink-0 items-center gap-3 sm:mt-0">
          <span className="text-sm text-(--text-secondary) sm:order-first">
            Every {formatInterval(website.auditIntervalMinutes)}
          </span>
          <WebsiteStatusBadge website={website} />
        </div>
      </div>
      <ChevronRight
        className="size-4.5 shrink-0 text-(--text-muted)"
        aria-hidden
      />
    </Link>
  </li>
);

const WebsiteList = () => {
  const [page, setPage] = useState(1);
  const { data, error, isFetching, refetch } = useWebsites(page);
  const { data: subscription } = useSubscription();

  const plan = subscription?.plan;
  const limit = plan?.maxWebsites ?? null;
  const isFull = data !== undefined && limit !== null && data.total >= limit;

  const renderList = () => {
    if (data?.total === 0) {
      return (
        <Card className="flex flex-col items-center gap-4 py-12 text-center">
          <Globe className="size-10 text-(--text-muted)" aria-hidden />
          <div className="space-y-1">
            <h2 className="font-semibold">No websites yet</h2>
            <p className="text-sm text-(--text-secondary)">
              Add the first website that you want to audit.
            </p>
          </div>
          <AddWebsiteLink />
        </Card>
      );
    }
    if (data) {
      return (
        <div className="space-y-4">
          <Card className="overflow-hidden p-0 sm:p-0">
            <ul className="divide-y divide-(--border-muted)">
              {data.results.map((website) => (
                <WebsiteRow key={website.id} website={website} />
              ))}
            </ul>
          </Card>
          <Pagination
            label="Website pages"
            page={data.page}
            totalPages={data.totalPages}
            isBusy={isFetching}
            onChange={setPage}
          />
        </div>
      );
    }
    return error ? (
      <Card>
        <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
      </Card>
    ) : (
      <Skeleton className="h-48" />
    );
  };

  return (
    <>
      <PageHeading
        title="Websites"
        description="Audits are not available yet. Your websites and their schedule are saved for them."
        action={data && data.total > 0 && !isFull && <AddWebsiteLink />}
      />
      {plan && data && data.total > 0 && (
        <p className="mb-4 text-sm text-(--text-secondary)">
          {limit === null
            ? `${data.total} added, with no limit on the ${plan.name} plan.`
            : `${data.total} of ${limit} on the ${plan.name} plan.`}
          {isFull && (
            <>
              {" "}
              <TextLink href={RoutePaths.BILLING}>Upgrade to add more</TextLink>
            </>
          )}
        </p>
      )}
      {renderList()}
    </>
  );
};

export default WebsiteList;
