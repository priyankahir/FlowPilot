import ActivityLog from "@/features/admin/ActivityLog";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Activity log" };

const ActivityPage = () => <ActivityLog />;

export default ActivityPage;
