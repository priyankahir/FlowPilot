"use client";

import CardMessage from "@/components/common/CardMessage";
import LoadError from "@/components/common/LoadError";
import PageColumns from "@/components/common/PageColumns";
import { Card } from "@/components/ui/card";
import { CardSkeleton } from "@/components/ui/skeleton";
import { ShoppingCart } from "lucide-react";
import BackToBilling from "./BackToBilling";
import { usePlans, useSubscription } from "./billing.service";
import OrderSummary from "./OrderSummary";
import PaymentCard from "./PaymentCard";

/** `planId` comes from the address bar, so it may be anything. */
const Checkout = ({ planId }: { planId: unknown }) => {
  const plans = usePlans();
  const subscription = useSubscription();
  const error = plans.error ?? subscription.error;

  if (plans.data && subscription.data) {
    const plan = plans.data.plans.find(({ id }) => id === planId);
    return plan && plan.price > 0 ? (
      <PageColumns>
        <OrderSummary
          plan={plan}
          catalogue={plans.data}
          className="@4xl/main:order-last"
        />
        <PaymentCard
          plan={plan}
          catalogue={plans.data}
          subscription={subscription.data}
        />
      </PageColumns>
    ) : (
      <Card>
        <CardMessage
          icon={ShoppingCart}
          title="No plan chosen"
          action={<BackToBilling />}
        >
          Choose a paid plan on the billing page first.
        </CardMessage>
      </Card>
    );
  }

  return error ? (
    <Card className="space-y-4">
      <LoadError
        error={error}
        onRetry={() => Promise.all([plans.refetch(), subscription.refetch()])}
        isRetrying={plans.isFetching || subscription.isFetching}
      />
      <BackToBilling />
    </Card>
  ) : (
    <PageColumns role="status" aria-label="Loading your order">
      <CardSkeleton className="h-95 @xl/main:h-73 @4xl/main:order-last @4xl/main:h-96" />
      <CardSkeleton className="h-114 @xl/main:h-67 @4xl/main:h-auto" />
    </PageColumns>
  );
};

export default Checkout;
