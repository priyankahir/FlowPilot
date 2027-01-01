import TextLink from "@/components/common/TextLink";
import { Card } from "@/components/ui/card";
import { RoutePaths } from "@/constants/routePaths";
import type { PlanCatalogue } from "@/features/billing/billing.service";
import PlanFeatureItem from "@/features/billing/PlanFeatureItem";
import { getPlanFeatures } from "@/features/billing/planFeatures";
import { formatPrice } from "@/lib/format";
import SectionHeading from "./SectionHeading";

/** The prices and the two limits of each plan. The pricing page has the rest. */
const PlansOverview = ({ currency, periodDays, plans }: PlanCatalogue) => (
  <section aria-labelledby="plans">
    <SectionHeading
      id="plans"
      title="Start for free, grow when you need to"
      text="Payments are simulated for now, so you can try every plan."
    />
    <Card className="reveal mt-8 overflow-hidden p-0">
      <ul className="grid divide-(--border-muted) max-sm:divide-y sm:grid-cols-3 sm:divide-x">
        {plans.map((plan) => (
          <li key={plan.id} className="p-5 sm:p-6">
            <h3 className="text-md font-semibold">{plan.name}</h3>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
              <span className="text-3xl font-semibold tabular-nums">
                {formatPrice(plan.price, currency)}
              </span>
              <span className="text-(--text-secondary)">
                {plan.price === 0 ? "no time limit" : `for ${periodDays} days`}
              </span>
            </p>
            <ul className="mt-4 space-y-2">
              {getPlanFeatures(plan)
                .slice(0, 2)
                .map((feature) => (
                  <PlanFeatureItem key={feature.label} {...feature} />
                ))}
            </ul>
          </li>
        ))}
      </ul>
      <p className="border-t border-(--border-muted) bg-(--bg-surface-hover) p-2 text-center">
        <TextLink href={RoutePaths.PRICING} className="inline-block p-2">
          Compare all the plans
        </TextLink>
      </p>
    </Card>
  </section>
);

export default PlansOverview;
