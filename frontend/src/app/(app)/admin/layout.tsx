import AdminOnly from "@/features/admin/AdminOnly";
import type { ReactNode } from "react";

const AdminLayout = ({ children }: { children: ReactNode }) => (
  <AdminOnly>{children}</AdminOnly>
);

export default AdminLayout;
