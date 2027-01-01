"use client";

import LoadError from "@/components/common/LoadError";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import WebsiteUsage from "@/features/websites/WebsiteUsage";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useSubscription, type Subscription } from "./billing.service";

const PlanAndEnd = ({ plan, currentPeriodEnd }: Subscription) => (
  <div className="mt-1.5 text-(--text-secondary)">
    <p>
      <span className="text-lg font-semibold text-(--text-primary)">
        {plan.name}
      </span>
      {currentPeriodEnd
        ? `, paid until ${formatDate(currentPeriodEnd)}.`
        : ", with no time limit."}
    </p>
    {currentPeriodEnd && (
      <p className="mt-1">
        It does not renew automatically. After that you move to Free.
      </p>
    )}
  </div>
);

/** The plan, when it ends and how much of it is used. */
const CurrentPlan = () => {
  const { data, error, isFetching, refetch } = useSubscription();

  return (
    <Card className="dark midnight-panel grid gap-x-10 gap-y-5 @3xl/main:grid-cols-2">
      <div aria-live="polite" className={cn(error && !data && "col-span-full")}>
        <h2 className="text-xs font-medium text-(--text-secondary)">
          Current plan
        </h2>
        {data ? (
          <PlanAndEnd {...data} />
        ) : error ? (
          <div className="mt-3">
            <LoadError
              error={error}
              onRetry={refetch}
              isRetrying={isFetching}
            />
          </div>
        ) : (
          <Skeleton className="mt-1.5 h-39 max-w-sm sm:h-34 @3xl/main:h-12.5" />
        )}
      </div>
      {data && <WebsiteUsage />}
    </Card>
  );
};

export default CurrentPlan;
