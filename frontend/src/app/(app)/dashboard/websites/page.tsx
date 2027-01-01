import WebsiteList from "@/features/websites/WebsiteList";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Websites" };

const WebsitesPage = () => <WebsiteList />;

export default WebsitesPage;
