import PublicHeader from "@/components/layout/PublicHeader";
import PricingPlans from "@/features/billing/PricingPlans";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Pricing" };

const PricingPage = () => (
  <div className="app-background flex min-h-dvh flex-col px-4 py-6 lg:px-8">
    <PublicHeader />
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-10 py-12">
      <div className="space-y-3 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Plans for one website or many
        </h1>
        <p className="mx-auto max-w-xl text-(--text-secondary)">
          FlowPilot is still being built, so audits are not available yet.
          Payments are simulated: you can try every plan and no money moves.
        </p>
      </div>
      <PricingPlans />
    </main>
  </div>
);

export default PricingPage;
