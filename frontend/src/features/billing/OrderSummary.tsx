import { Detail, DetailList } from "@/components/common/DetailList";
import { Card, CardHeader, CardSplit } from "@/components/ui/card";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Plan, PlanCatalogue } from "./billing.service";
import PlanFeatureItem from "./PlanFeatureItem";
import { getPlanFeatures } from "./planFeatures";

type OrderSummaryProps = {
  plan: Plan;
  catalogue: PlanCatalogue;
  className?: string;
};

const OrderSummary = ({ plan, catalogue, className }: OrderSummaryProps) => (
  <Card className={cn("space-y-4", className)}>
    <CardHeader title="Order summary" />
    <CardSplit>
      <DetailList>
        <Detail label="Plan">{plan.name}</Detail>
        <Detail label="Period">{catalogue.periodDays} days</Detail>
      </DetailList>
      <ul className="space-y-2">
        {getPlanFeatures(plan)
          .filter(({ isIncluded }) => isIncluded)
          .map((feature) => (
            <PlanFeatureItem key={feature.label} {...feature} />
          ))}
      </ul>
    </CardSplit>
    <dl className="flex items-baseline justify-between gap-4 border-t border-(--border-muted) pt-4">
      <dt className="font-medium">Total</dt>
      <dd className="text-3xl font-semibold tabular-nums">
        {formatPrice(plan.price, catalogue.currency)}
      </dd>
    </dl>
  </Card>
);

export default OrderSummary;
