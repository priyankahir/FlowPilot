import AllPayments from "@/features/admin/AllPayments";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "All payments" };

const AllPaymentsPage = () => (
  <Suspense>
    <AllPayments />
  </Suspense>
);

export default AllPaymentsPage;
