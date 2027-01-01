import { RoutePaths } from "@/constants/routePaths";
import RoleGuard from "@/features/auth/RoleGuard";
import type { ReactNode } from "react";

const AdminLayout = ({ children }: { children: ReactNode }) => (
  <RoleGuard area={RoutePaths.ADMIN}>{children}</RoleGuard>
);

export default AdminLayout;
