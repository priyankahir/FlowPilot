import DashboardShell from "@/components/layout/DashboardShell";
import DashboardSkeleton from "@/components/layout/DashboardSkeleton";
import AdminOnly from "@/features/admin/AdminOnly";
import { CurrentUserProvider } from "@/features/auth/CurrentUserProvider";
import type { ReactNode } from "react";

const AdminLayout = ({ children }: { children: ReactNode }) => (
  <CurrentUserProvider fallback={<DashboardSkeleton />}>
    <AdminOnly>
      <DashboardShell plan={null}>{children}</DashboardShell>
    </AdminOnly>
  </CurrentUserProvider>
);

export default AdminLayout;
