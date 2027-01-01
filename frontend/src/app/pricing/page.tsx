import PublicFrame from "@/components/layout/PublicFrame";
import AccountLinks from "@/features/auth/AccountLinks";
import { PLANS_KEY } from "@/features/billing/billing.service";
import { fetchPlans } from "@/features/billing/fetchPlans";
import PricingPlans from "@/features/billing/PricingPlans";
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { Check } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Compare the FlowPilot plans: how many websites each one holds and how often they can be audited. Start for free, without card details.",
};

const FACTS = [
  "Each payment covers 30 days",
  "No automatic renewal",
  "Payments are simulated",
];

const PricingPage = async () => {
  const queryClient = new QueryClient();
  // If this fails, the browser asks again and shows the error.
  await queryClient.prefetchQuery({
    queryKey: PLANS_KEY,
    queryFn: fetchPlans,
  });

  return (
    <PublicFrame accountLinks={<AccountLinks />}>
      <div className="mb-10 space-y-4 text-center">
        <h1 className="text-3xl font-semibold sm:text-4xl">
          Plans for one website or many
        </h1>
        <p className="mx-auto max-w-xl text-md text-(--text-secondary-strong)">
          FlowPilot is still being built, so audits are not available yet.
          Payments are simulated: you can try every plan and no money moves.
        </p>
      </div>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PricingPlans />
      </HydrationBoundary>
      <ul className="mt-8 grid justify-center gap-x-8 gap-y-2 text-(--text-secondary-strong) sm:flex">
        {FACTS.map((fact) => (
          <li key={fact} className="flex items-center gap-2">
            <Check className="size-4 text-(--color-primary)" aria-hidden />
            {fact}
          </li>
        ))}
      </ul>
    </PublicFrame>
  );
};

export default PricingPage;
