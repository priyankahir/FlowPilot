"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Check, Minus, RefreshCw } from "lucide-react";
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
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <p role="alert" className="text-sm text-(--rejected-icon)">
          {getApiErrorMessage(error)}
        </p>
        <Button
          variant="outline"
          leftIcon={RefreshCw}
          isLoading={isFetching}
          onClick={() => void refetch()}
        >
          Try again
        </Button>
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
                  {isCurrent && (
                    <span className="rounded-lg bg-(--color-primary-subtle) px-2 py-1 text-xs font-medium text-(--text-link)">
                      Current plan
                    </span>
                  )}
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
