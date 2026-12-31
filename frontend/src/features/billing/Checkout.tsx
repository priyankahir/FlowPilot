"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDate, formatPrice } from "@/lib/format";
import { CircleCheck, FlaskConical } from "lucide-react";
import Link from "next/link";
import {
  usePayment,
  usePlans,
  useSubscription,
  type Plan,
  type PlanCatalogue,
  type Subscription,
} from "./billing.service";

const BackToBilling = () => (
  <Link
    href={RoutePaths.BILLING}
    className={buttonVariants({ variant: "outline" })}
  >
    Back to billing
  </Link>
);

const describeEffect = (
  plan: Plan,
  current: Subscription,
  periodDays: number,
): string => {
  if (current.plan.id === plan.id) {
    return `Adds ${periodDays} days to your current plan.`;
  }
  return current.currentPeriodEnd
    ? `Starts today. The remaining days of your ${current.plan.name} plan are not carried over.`
    : "Starts today.";
};

const PaymentForm = ({
  plan,
  catalogue,
  subscription,
}: {
  plan: Plan;
  catalogue: PlanCatalogue;
  subscription: Subscription;
}) => {
  const payment = usePayment();

  if (payment.isSuccess) {
    const { plan: newPlan, currentPeriodEnd } = payment.data;
    return (
      <div role="status" className="space-y-5">
        <div className="flex items-start gap-3">
          <CircleCheck
            className="mt-0.5 size-5 shrink-0 text-(--success-icon)"
            aria-hidden
          />
          <div className="space-y-1">
            <h2 className="font-semibold">
              You are on the {newPlan.name} plan
            </h2>
            {currentPeriodEnd && (
              <p className="text-sm text-(--text-secondary)">
                Active until {formatDate(currentPeriodEnd)}. It does not renew
                automatically.
              </p>
            )}
          </div>
        </div>
        <BackToBilling />
      </div>
    );
  }

  const pay = (outcome: "success" | "failure") =>
    payment.mutate({ plan: plan.id, outcome });
  const price = formatPrice(plan.price, catalogue.currency);

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-lg border border-(--info-border) bg-(--info-bg) px-3 py-2.5 text-sm text-(--info-text)">
        <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          This is a simulated payment. No money moves, and no card details are
          needed.
        </p>
      </div>
      <dl className="divide-y divide-(--border-muted) text-sm">
        <div className="flex justify-between gap-4 pb-3">
          <dt className="text-(--text-secondary)">Plan</dt>
          <dd className="font-medium">
            {plan.name}, {catalogue.periodDays} days
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-(--text-secondary)">Total</dt>
          <dd className="font-semibold">{price}</dd>
        </div>
      </dl>
      <p className="text-sm text-(--text-secondary)">
        {describeEffect(plan, subscription, catalogue.periodDays)}
      </p>
      {payment.error && (
        <p
          role="alert"
          className="rounded-lg border border-(--rejected-border) bg-(--rejected-bg) px-3 py-2.5 text-sm text-(--rejected-text)"
        >
          {getApiErrorMessage(payment.error)}
        </p>
      )}
      <div className="space-y-3">
        <Button
          size="lg"
          fullWidth
          isLoading={payment.isPending}
          onClick={() => pay("success")}
        >
          Pay {price} (simulated)
        </Button>
        <Button
          variant="outline"
          fullWidth
          disabled={payment.isPending}
          onClick={() => pay("failure")}
        >
          Simulate a declined payment
        </Button>
        <Link
          href={RoutePaths.BILLING}
          className={buttonVariants({ variant: "ghost", fullWidth: true })}
        >
          Cancel
        </Link>
      </div>
    </div>
  );
};

/** `planId` comes from the address bar, so it may be anything. */
const Checkout = ({ planId }: { planId: unknown }) => {
  const plans = usePlans();
  const subscription = useSubscription();
  const error = plans.error ?? subscription.error;

  const renderContent = () => {
    if (plans.data && subscription.data) {
      const plan = plans.data.plans.find(({ id }) => id === planId);
      return plan && plan.price > 0 ? (
        <PaymentForm
          plan={plan}
          catalogue={plans.data}
          subscription={subscription.data}
        />
      ) : (
        <div className="space-y-4">
          <p className="text-sm">
            Choose a paid plan on the billing page first.
          </p>
          <BackToBilling />
        </div>
      );
    }
    if (error) {
      return (
        <div className="space-y-4">
          <p role="alert" className="text-sm text-(--rejected-icon)">
            {getApiErrorMessage(error)}
          </p>
          <BackToBilling />
        </div>
      );
    }
    return <Skeleton className="h-72" />;
  };

  return <Card className="max-w-md">{renderContent()}</Card>;
};

export default Checkout;
