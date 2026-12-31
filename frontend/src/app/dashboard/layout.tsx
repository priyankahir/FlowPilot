import DashboardShell from "@/components/layout/DashboardShell";
import DashboardSkeleton from "@/components/layout/DashboardSkeleton";
import { CurrentUserProvider } from "@/features/auth/CurrentUserProvider";
import type { ReactNode } from "react";

const DashboardLayout = ({ children }: { children: ReactNode }) => (
  <CurrentUserProvider fallback={<DashboardSkeleton />}>
    <DashboardShell>{children}</DashboardShell>
  </CurrentUserProvider>
);

export default DashboardLayout;
