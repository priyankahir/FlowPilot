"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import { useSubscription } from "@/features/billing/billing.service";
import { useWebsites } from "@/features/websites/websites.service";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

const describeUsage = (total: number, limit: number | null): string => {
  const noun = (limit ?? total) === 1 ? "website" : "websites";
  return limit === null ? `${total} ${noun}` : `${total} of ${limit} ${noun}`;
};

export const PlanLinkSkeleton = () => (
  <div className="space-y-1.5 px-2.5 py-2">
    <Skeleton className="h-4 w-20" />
    <Skeleton className="h-4 w-32" />
  </div>
);

/** The plan and what is used of it. Left out when it cannot be loaded: Billing explains why. */
const PlanLink = () => {
  const subscription = useSubscription();
  const websites = useWebsites(1);

  if (subscription.isPending || websites.isPending) return <PlanLinkSkeleton />;
  if (!subscription.data || !websites.data) return null;

  const { name, maxWebsites } = subscription.data.plan;
  return (
    <Link
      href={RoutePaths.BILLING}
      className="flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-(--bg-muted)"
    >
      <div>
        <p className="font-medium whitespace-nowrap">{name} plan</p>
        <p className="text-xs whitespace-nowrap text-(--text-secondary) tabular-nums">
          {describeUsage(websites.data.total, maxWebsites)}
        </p>
      </div>
      <ChevronRight
        className="size-4 shrink-0 text-(--text-muted)"
        aria-hidden
      />
    </Link>
  );
};

export default PlanLink;
