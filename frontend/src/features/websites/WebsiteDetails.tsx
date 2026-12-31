"use client";

import LoadError from "@/components/common/LoadError";
import PageHeading from "@/components/common/PageHeading";
import TextLink from "@/components/common/TextLink";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import { useSubscription } from "@/features/billing/billing.service";
import { getApiErrorCode } from "@/lib/apiError";
import { ExternalLink } from "lucide-react";
import DeleteWebsiteCard from "./DeleteWebsiteCard";
import EditWebsiteForm from "./EditWebsiteForm";
import { useWebsite } from "./websites.service";
import WebsiteStatusCard from "./WebsiteStatusCard";

const WebsiteDetails = ({ websiteId }: { websiteId: string }) => {
  const website = useWebsite(websiteId);
  const subscription = useSubscription();
  const error = website.error ?? subscription.error;

  // Checked first: a website deleted elsewhere may still be in the cache.
  if (getApiErrorCode(website.error) === "NOT_FOUND") {
    return (
      <>
        <PageHeading
          title="Website not found"
          description="It may have been deleted."
        />
        <TextLink href={RoutePaths.WEBSITES}>Back to websites</TextLink>
      </>
    );
  }

  if (website.data && subscription.data) {
    const { name, url } = website.data;
    return (
      <>
        <PageHeading
          title={name}
          description={
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-1.5 rounded-sm hover:text-(--text-link) hover:underline focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:outline-none"
            >
              <span className="min-w-0 break-all">{url}</span>
              <ExternalLink className="size-3.5 shrink-0" aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          }
        />
        <div className="max-w-2xl space-y-6">
          <WebsiteStatusCard website={website.data} />
          <Card>
            <h2 className="mb-4 font-semibold">Settings</h2>
            <EditWebsiteForm
              website={website.data}
              plan={subscription.data.plan}
            />
          </Card>
          <DeleteWebsiteCard website={website.data} />
        </div>
      </>
    );
  }

  return error ? (
    <Card>
      <LoadError
        error={error}
        onRetry={() => Promise.all([website.refetch(), subscription.refetch()])}
        isRetrying={website.isFetching || subscription.isFetching}
      />
    </Card>
  ) : (
    <div role="status" aria-label="Loading website" className="space-y-6">
      <Skeleton className="h-14 max-w-sm" />
      <Skeleton className="h-24 max-w-2xl" />
      <Skeleton className="h-72 max-w-2xl" />
    </div>
  );
};

export default WebsiteDetails;
