"use client";

import KeyFigure from "@/components/common/KeyFigure";
import LoadError from "@/components/common/LoadError";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useSubscription,
  type Subscription,
} from "@/features/billing/billing.service";
import PlanFeatureItem from "@/features/billing/PlanFeatureItem";
import WebsiteUsage from "@/features/websites/WebsiteUsage";
import { formatDate, formatInterval } from "@/lib/format";
import { cn } from "@/lib/utils";

const PlanFacts = ({ plan, currentPeriodEnd }: Subscription) => (
  <>
    <KeyFigure label="Plan" value={plan.name}>
      {currentPeriodEnd
        ? `Paid until ${formatDate(currentPeriodEnd)}`
        : "No time limit"}
    </KeyFigure>
    <div className="@max-2xl/main:order-1 @max-2xl/main:col-span-2">
      <WebsiteUsage />
    </div>
    <KeyFigure
      label="Shortest audit interval"
      value={`Every ${formatInterval(plan.minAuditIntervalMinutes)}`}
    >
      Chosen for each website
    </KeyFigure>
    <div className="@max-2xl/main:order-2 @max-2xl/main:col-span-2">
      <p className="text-xs font-medium text-(--text-secondary)">Features</p>
      <ul className="mt-2 space-y-1.5 @max-2xl/main:flex @max-2xl/main:flex-wrap @max-2xl/main:gap-x-4 @max-2xl/main:text-xs">
        <PlanFeatureItem
          label="AI recommendations"
          isIncluded={plan.hasAiRecommendations}
        />
        <PlanFeatureItem
          label="Priority processing"
          isIncluded={plan.hasPriorityProcessing}
        />
      </ul>
    </div>
  </>
);

/** The plan and what is left of it, side by side where there is room. */
const PlanSummary = ({ className }: { className?: string }) => {
  const { data, error, isFetching, refetch } = useSubscription();

  return (
    <Card className={cn("dark midnight-panel overflow-hidden p-0", className)}>
      {data ? (
        // Every part has a line above and before it. The outer ones are cut off by the card.
        <div className="-mt-px -ml-px grid grid-cols-[1fr_1.2fr] *:border-t *:border-l *:border-(--border-default) *:p-(--card-padding) @2xl/main:grid-cols-2 @5xl/main:grid-cols-[4fr_7fr_4fr_4fr]">
          <PlanFacts {...data} />
        </div>
      ) : (
        <div className="p-(--card-padding)">
          {error ? (
            <LoadError
              error={error}
              onRetry={refetch}
              isRetrying={isFetching}
            />
          ) : (
            <Skeleton className="h-68 @2xl/main:h-46 @5xl/main:h-18" />
          )}
        </div>
      )}
    </Card>
  );
};

export default PlanSummary;
