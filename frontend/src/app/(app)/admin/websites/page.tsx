import AllWebsites from "@/features/admin/AllWebsites";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "All websites" };

const AllWebsitesPage = () => (
  <Suspense>
    <AllWebsites />
  </Suspense>
);

export default AllWebsitesPage;
