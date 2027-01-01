import PageHeading from "@/components/common/PageHeading";
import BillingPlans from "@/features/billing/BillingPlans";
import PaymentHistory from "@/features/billing/PaymentHistory";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Billing" };

const BillingPage = () => (
  <>
    <PageHeading
      title="Billing"
      description="Your plan, its limits and your payments."
    />
    <div className="space-y-6">
      <BillingPlans />
      <PaymentHistory />
    </div>
  </>
);

export default BillingPage;
