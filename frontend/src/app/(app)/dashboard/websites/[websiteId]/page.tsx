import WebsiteDetails from "@/features/websites/WebsiteDetails";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Website" };

const WebsitePage = async ({
  params,
}: PageProps<"/dashboard/websites/[websiteId]">) => (
  <WebsiteDetails websiteId={(await params).websiteId} />
);

export default WebsitePage;
