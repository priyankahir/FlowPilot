"use client";

import ConfirmDialog from "@/components/common/ConfirmDialog";
import { showToast } from "@/components/feedback/showToast";
import { Button, buttonVariants } from "@/components/ui/button";
import { getCheckoutPath } from "@/constants/routePaths";
import { getApiErrorMessage } from "@/lib/apiError";
import Link from "next/link";
import { useState } from "react";
import { useDowngrade, useSubscription, type Plan } from "./billing.service";
import CurrentPlan from "./CurrentPlan";
import PlanGrid from "./PlanGrid";

const BillingPlans = () => {
  const { data: subscription } = useSubscription();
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
    const steps = rank(plan.id) - rank(currentPlan.id);
    if (steps < 0) {
      return (
        <Button variant="outline" fullWidth onClick={() => setTarget(plan)}>
          Change to {plan.name}
        </Button>
      );
    }
    return (
      <Link
        href={getCheckoutPath(plan.id)}
        className={buttonVariants({
          // Only the next plan stands out.
          variant: steps === 1 ? "primary" : "outline",
          fullWidth: true,
        })}
      >
        {steps === 0 ? "Add days" : `Upgrade to ${plan.name}`}
      </Link>
    );
  };

  return (
    <>
      <CurrentPlan />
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
          : "The lower limits apply now. Your paid days stay, and the price difference is not refunded."}{" "}
        If you have more websites than the plan allows, the newest are paused.
        Nothing is deleted.
      </ConfirmDialog>
    </>
  );
};

export default BillingPlans;
