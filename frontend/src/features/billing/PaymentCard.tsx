"use client";

import CardMessage from "@/components/common/CardMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { RoutePaths } from "@/constants/routePaths";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDate, formatPrice } from "@/lib/format";
import { CalendarCheck, CalendarX, Check } from "lucide-react";
import Link from "next/link";
import {
  simulatePayment,
  usePayment,
  type Payment,
  type PaymentConfirmation,
  type Plan,
  type PlanCatalogue,
  type Subscription,
} from "./billing.service";
import BackToBilling from "./BackToBilling";
import { CheckoutError, payWithRazorpay } from "./razorpay";
import TestPaymentNotice from "./TestPaymentNotice";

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

const PaymentSuccess = ({ plan, currentPeriodEnd }: Subscription) => (
  <Card role="status">
    <CardMessage
      icon={Check}
      tone="success"
      title={`You are on the ${plan.name} plan`}
      action={<BackToBilling />}
    >
      {currentPeriodEnd &&
        `Active until ${formatDate(currentPeriodEnd)}. It does not renew automatically.`}
    </CardMessage>
  </Card>
);

const describeError = (error: Error): string =>
  error instanceof CheckoutError ? error.message : getApiErrorMessage(error);

type PaymentCardProps = {
  plan: Plan;
  catalogue: PlanCatalogue;
  subscription: Subscription;
};

const PaymentCard = ({ plan, catalogue, subscription }: PaymentCardProps) => {
  const payment = usePayment();
  if (payment.isSuccess) return <PaymentSuccess {...payment.data} />;

  const { checkout } = catalogue;
  const isSimulated = checkout.provider === "simulated";
  const pay = (payOrder: (order: Payment) => Promise<PaymentConfirmation>) =>
    payment.mutate({ plan: plan.id, payOrder });

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader title="Payment" />
      <TestPaymentNotice isSimulated={isSimulated} />
      <ul className="space-y-3 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-(--text-muted) [&>li]:flex [&>li]:gap-2.5">
        <li>
          <CalendarCheck aria-hidden />
          <p>{describeEffect(plan, subscription, catalogue.periodDays)}</p>
        </li>
        <li>
          <CalendarX aria-hidden />
          <p>It does not renew automatically. After that you move to Free.</p>
        </li>
      </ul>
      {payment.error && (
        <Notice variant="danger" role="alert">
          {describeError(payment.error)}
        </Notice>
      )}
      <div className="mt-auto flex gap-2 border-t border-(--border-muted) pt-4 max-sm:flex-col sm:flex-wrap">
        <Button
          isLoading={payment.isPending}
          onClick={() =>
            pay((order) =>
              checkout.provider === "razorpay"
                ? payWithRazorpay(
                    checkout.keyId,
                    order,
                    `${plan.name} plan for ${catalogue.periodDays} days`,
                  )
                : simulatePayment(order, "success"),
            )
          }
        >
          Pay {formatPrice(plan.price, catalogue.currency)}
          {isSimulated && " (simulated)"}
        </Button>
        {isSimulated && (
          <Button
            variant="outline"
            disabled={payment.isPending}
            onClick={() => pay((order) => simulatePayment(order, "failure"))}
          >
            Simulate a declined payment
          </Button>
        )}
        <Link
          href={RoutePaths.BILLING}
          className={buttonVariants({ variant: "ghost" })}
        >
          Cancel
        </Link>
      </div>
    </Card>
  );
};

export default PaymentCard;
