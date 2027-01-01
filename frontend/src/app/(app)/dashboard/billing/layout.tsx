import { RoutePaths } from "@/constants/routePaths";
import RoleGuard from "@/features/auth/RoleGuard";
import type { ReactNode } from "react";

const BillingLayout = ({ children }: { children: ReactNode }) => (
  <RoleGuard area={RoutePaths.BILLING}>{children}</RoleGuard>
);

export default BillingLayout;
