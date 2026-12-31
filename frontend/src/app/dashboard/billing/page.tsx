import PageHeading from "@/components/common/PageHeading";
import BillingPlans from "@/features/billing/BillingPlans";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Billing" };

const BillingPage = () => (
  <>
    <PageHeading title="Billing" description="Your plan and its limits." />
    <BillingPlans />
  </>
);

export default BillingPage;
