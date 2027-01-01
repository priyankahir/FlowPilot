"use client";

import LoadError from "@/components/common/LoadError";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CardSkeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { usePlans, type Plan, type PlanId } from "./billing.service";
import PlanFeatureItem from "./PlanFeatureItem";
import { getPlanFeatures } from "./planFeatures";

type PlanGridProps = {
  currentPlanId?: PlanId;
  /** Receives the plans in order, so that an action can compare them. */
  renderAction: (plan: Plan, plans: Plan[]) => ReactNode;
};

const GRID_CLASS = "grid gap-6 @2xl:grid-cols-3 @max-4xl:gap-x-4";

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
      <div role="status" aria-label="Loading plans" className="@container">
        <div className={GRID_CLASS}>
          <CardSkeleton className="h-90" />
          <CardSkeleton className="h-90" />
          <CardSkeleton className="h-90" />
        </div>
      </div>
    );
  }

  return (
    <div className="@container">
      <ul className={GRID_CLASS}>
        {data.plans.map((plan) => {
          const isCurrent = plan.id === currentPlanId;
          const action = renderAction(plan, data.plans);
          return (
            // The seven lines of a plan are rows of the outer grid, so each of
            // them is as high as the same line of the other plans.
            <li
              key={plan.id}
              className="grid @2xl:row-span-7 @2xl:grid-rows-subgrid"
            >
              <Card
                className={cn(
                  "grid content-start gap-y-0 @2xl:row-span-7 @2xl:grid-rows-subgrid",
                  isCurrent && "border-(--color-primary)",
                )}
              >
                <div className="pb-4">
                  <div className="flex min-h-6 flex-wrap items-center justify-between gap-2">
                    <h2 className="text-md font-semibold">{plan.name}</h2>
                    {isCurrent && <Badge variant="primary">Current plan</Badge>}
                  </div>
                  <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
                    <span className="text-3xl font-semibold tabular-nums">
                      {formatPrice(plan.price, data.currency)}
                    </span>
                    <span className="text-(--text-secondary)">
                      {plan.price === 0
                        ? "no time limit"
                        : `for ${data.periodDays} days`}
                    </span>
                  </p>
                </div>
                <ul className="grid @2xl:row-span-5 @2xl:grid-rows-subgrid">
                  {getPlanFeatures(plan).map((feature) => (
                    <PlanFeatureItem
                      key={feature.label}
                      {...feature}
                      className="border-t border-(--border-muted) py-2"
                    />
                  ))}
                </ul>
                {action && <div className="mt-3">{action}</div>}
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default PlanGrid;
