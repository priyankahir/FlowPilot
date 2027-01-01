import AllPayments from "@/features/admin/AllPayments";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "All payments" };

/** The filters are in the address, which is not known while the page is built. */
const AllPaymentsPage = () => (
  <Suspense>
    <AllPayments />
  </Suspense>
);

export default AllPaymentsPage;
