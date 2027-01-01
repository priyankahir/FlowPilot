"use client";

import CardMessage from "@/components/common/CardMessage";
import LoadError from "@/components/common/LoadError";
import PageColumns from "@/components/common/PageColumns";
import PageHeading from "@/components/common/PageHeading";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import AuditHistory from "@/features/audits/AuditHistory";
import AuditNowButton from "@/features/audits/AuditNowButton";
import { useSubscription } from "@/features/billing/billing.service";
import { getApiErrorCode } from "@/lib/apiError";
import { ExternalLink, SearchX } from "lucide-react";
import Link from "next/link";
import DeleteWebsiteCard from "./DeleteWebsiteCard";
import EditWebsiteForm from "./EditWebsiteForm";
import { useWebsite } from "./websites.service";
import WebsiteStatusCard from "./WebsiteStatusCard";

const NotFound = () => (
  <Card>
    <CardMessage
      icon={SearchX}
      title="Website not found"
      titleAs="h1"
      action={
        <Link
          href={RoutePaths.WEBSITES}
          className={buttonVariants({ variant: "outline" })}
        >
          Back to websites
        </Link>
      }
    >
      It may have been deleted.
    </CardMessage>
  </Card>
);

const Loading = () => (
  <div role="status" aria-label="Loading website">
    <div className="mb-6 flex h-16 flex-col justify-between sm:h-14">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-5 w-72" />
    </div>
    <PageColumns>
      <CardSkeleton className="h-75 @xl/main:h-48 @4xl/main:order-last @4xl/main:h-auto" />
      <div className="space-y-6">
        <CardSkeleton className="h-64" />
        <CardSkeleton className="h-82 @xl/main:h-58" />
        <CardSkeleton lines={1} className="h-27 @xl/main:h-24" />
      </div>
    </PageColumns>
  </div>
);

const WebsiteAddress = ({ url }: { url: string }) => (
  <a
    href={url}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex max-w-full items-center gap-1.5 rounded-sm underline-offset-4 transition-colors hover:text-(--text-link) hover:underline"
  >
    <span className="min-w-0 break-all">{url}</span>
    <ExternalLink className="size-3.5 shrink-0" aria-hidden />
    <span className="sr-only">(opens in a new tab)</span>
  </a>
);

const WebsiteDetails = ({ websiteId }: { websiteId: string }) => {
  const website = useWebsite(websiteId);
  const subscription = useSubscription();
  const error = website.error ?? subscription.error;

  // Checked first: a website deleted elsewhere may still be in the cache.
  if (getApiErrorCode(website.error) === "NOT_FOUND") return <NotFound />;

  if (website.data && subscription.data) {
    return (
      <>
        <PageHeading
          title={website.data.name}
          description={<WebsiteAddress url={website.data.url} />}
          action={
            website.data.status === "active" && (
              <AuditNowButton websiteId={website.data.id} />
            )
          }
        />
        <PageColumns>
          <WebsiteStatusCard
            website={website.data}
            className="@4xl/main:order-last @4xl/main:self-start"
          />
          <div className="min-w-0 space-y-6">
            <AuditHistory
              websiteId={website.data.id}
              isPaused={website.data.status === "paused"}
            />
            <Card className="space-y-4">
              <CardHeader title="Settings" />
              <EditWebsiteForm
                website={website.data}
                plan={subscription.data.plan}
              />
            </Card>
            <DeleteWebsiteCard website={website.data} />
          </div>
        </PageColumns>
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
    <Loading />
  );
};

export default WebsiteDetails;
