import AllAudits from "@/features/admin/AllAudits";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "All audits" };

/** The filters are in the address, which is not known while the page is built. */
const AllAuditsPage = () => (
  <Suspense>
    <AllAudits />
  </Suspense>
);

export default AllAuditsPage;
