import AllWebsites from "@/features/admin/AllWebsites";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "All websites" };

/** The filters are in the address, which is not known while the page is built. */
const AllWebsitesPage = () => (
  <Suspense>
    <AllWebsites />
  </Suspense>
);

export default AllWebsitesPage;
