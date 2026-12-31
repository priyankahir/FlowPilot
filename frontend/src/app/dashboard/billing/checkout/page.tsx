import PageHeading from "@/components/common/PageHeading";
import Checkout from "@/features/billing/Checkout";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Checkout" };

const CheckoutPage = async ({
  searchParams,
}: PageProps<"/dashboard/billing/checkout">) => (
  <>
    <PageHeading title="Checkout" description="Check your order and pay." />
    <Checkout planId={(await searchParams).plan} />
  </>
);

export default CheckoutPage;
