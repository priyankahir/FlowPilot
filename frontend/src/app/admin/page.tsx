import AdminOverview from "@/features/admin/AdminOverview";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin overview" };

const AdminPage = () => <AdminOverview />;

export default AdminPage;
