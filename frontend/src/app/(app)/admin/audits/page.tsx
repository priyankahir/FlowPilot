import AllAudits from "@/features/admin/AllAudits";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "All audits" };

const AllAuditsPage = () => (
  <Suspense>
    <AllAudits />
  </Suspense>
);

export default AllAuditsPage;
