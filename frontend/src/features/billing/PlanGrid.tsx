"use client";

import LoadError from "@/components/common/LoadError";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Check, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { usePlans, type Plan, type PlanId } from "./billing.service";
import { getPlanFeatures } from "./planFeatures";

type PlanGridProps = {
  currentPlanId?: PlanId;
  /** Receives the plans in order, so that an action can compare them. */
  renderAction: (plan: Plan, plans: Plan[]) => ReactNode;
};

const PlanGrid = ({ currentPlanId, renderAction }: PlanGridProps) => {
  const { data, error, isFetching, refetch } = usePlans();

  if (error && !data) {
    return (
      <Card>
        <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
      </Card>
    );
  }

  if (!data) {
    return (
      <div
        className="grid gap-6 lg:grid-cols-3"
        role="status"
        aria-label="Loading plans"
      >
        <Skeleton className="h-88" />
        <Skeleton className="h-88" />
        <Skeleton className="h-88" />
      </div>
    );
  }

  return (
    <ul className="grid gap-6 lg:grid-cols-3">
      {data.plans.map((plan) => {
        const isCurrent = plan.id === currentPlanId;
        return (
          <li key={plan.id}>
            <Card
              className={cn(
                "flex h-full flex-col gap-5",
                isCurrent && "border-(--color-primary)",
              )}
            >
              <div>
                <div className="flex min-h-7 items-center justify-between gap-2">
                  <h2 className="font-semibold">{plan.name}</h2>
                  {isCurrent && <Badge variant="primary">Current plan</Badge>}
                </div>
                <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
                  <span className="text-3xl font-semibold tracking-tight">
                    {formatPrice(plan.price, data.currency)}
                  </span>
                  <span className="text-sm text-(--text-secondary)">
                    {plan.price === 0
                      ? "no time limit"
                      : `for ${data.periodDays} days`}
                  </span>
                </p>
              </div>
              <ul className="flex-1 space-y-2.5 text-sm">
                {getPlanFeatures(plan).map(({ label, isIncluded }) => {
                  const Icon = isIncluded ? Check : Minus;
                  return (
                    <li
                      key={label}
                      className={cn(
                        "flex items-center gap-2.5",
                        !isIncluded && "text-(--text-muted)",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          isIncluded && "text-(--success-icon)",
                        )}
                        aria-hidden
                      />
                      <span>
                        {!isIncluded && <span className="sr-only">No </span>}
                        {label}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {renderAction(plan, data.plans)}
            </Card>
          </li>
        );
      })}
    </ul>
  );
};

export default PlanGrid;
