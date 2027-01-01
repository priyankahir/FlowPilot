import DashboardShell from "@/components/layout/DashboardShell";
import DashboardSkeleton from "@/components/layout/DashboardSkeleton";
import { CurrentUserProvider } from "@/features/auth/CurrentUserProvider";
import type { ReactNode } from "react";

/** Shared by all pages behind the sign-in. Admins see more sections in the same place. */
const AppLayout = ({ children }: { children: ReactNode }) => (
  <CurrentUserProvider fallback={<DashboardSkeleton />}>
    <DashboardShell>{children}</DashboardShell>
  </CurrentUserProvider>
);

export default AppLayout;
