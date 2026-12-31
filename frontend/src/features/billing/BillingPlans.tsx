"use client";

import ConfirmDialog from "@/components/common/ConfirmDialog";
import { showToast } from "@/components/feedback/showToast";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCheckoutPath } from "@/constants/routePaths";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDate } from "@/lib/format";
import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useDowngrade, useSubscription, type Plan } from "./billing.service";
import PlanGrid from "./PlanGrid";

const BillingPlans = () => {
  const { data: subscription, error, isFetching, refetch } = useSubscription();
  const downgrade = useDowngrade();
  const [target, setTarget] = useState<Plan | null>(null);
  const currentPlan = subscription?.plan;

  const confirmDowngrade = () => {
    if (!target) return;
    downgrade.mutate(target.id, {
      onSuccess: ({ plan }) =>
        showToast("success", `You are now on the ${plan.name} plan`),
      onError: (failure) => showToast("error", getApiErrorMessage(failure)),
      onSettled: () => setTarget(null),
    });
  };

  const renderAction = (plan: Plan, plans: Plan[]) => {
    if (!currentPlan || (plan.id === currentPlan.id && plan.price === 0)) {
      return null;
    }
    const rank = (id: string) => plans.findIndex((item) => item.id === id);
    if (rank(plan.id) >= rank(currentPlan.id)) {
      return (
        <Link
          href={getCheckoutPath(plan.id)}
          className={buttonVariants({ fullWidth: true })}
        >
          {plan.id === currentPlan.id ? "Add days" : `Upgrade to ${plan.name}`}
        </Link>
      );
    }
    return (
      <Button variant="outline" fullWidth onClick={() => setTarget(plan)}>
        Change to {plan.name}
      </Button>
    );
  };

  return (
    <div className="space-y-6">
      <Card aria-live="polite">
        <h2 className="font-semibold">Current plan</h2>
        {subscription ? (
          <p className="mt-1 text-sm text-(--text-secondary)">
            {subscription.currentPeriodEnd
              ? `${subscription.plan.name}, paid until ${formatDate(subscription.currentPeriodEnd)}. It does not renew automatically. After that you move to Free.`
              : `${subscription.plan.name}, with no time limit.`}
          </p>
        ) : error ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-(--rejected-icon)">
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
          </div>
        ) : (
          <Skeleton className="mt-2 h-5 max-w-sm" />
        )}
      </Card>
      <PlanGrid currentPlanId={currentPlan?.id} renderAction={renderAction} />
      <ConfirmDialog
        isOpen={target !== null}
        onClose={() => setTarget(null)}
        onConfirm={confirmDowngrade}
        isBusy={downgrade.isPending}
        title={`Change to ${target?.name}?`}
        confirmLabel={`Change to ${target?.name}`}
      >
        {target?.price === 0
          ? "Your paid plan ends now. The remaining days are not refunded."
          : "The lower limits apply now. Your paid days stay, and the price difference is not refunded."}
      </ConfirmDialog>
    </div>
  );
};

export default BillingPlans;
