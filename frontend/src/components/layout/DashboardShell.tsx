import type { ReactNode } from "react";
import PlanLink from "./PlanLink";
import ShellFrame from "./ShellFrame";
import UserMenu from "./UserMenu";

const DashboardShell = ({ children }: { children: ReactNode }) => (
  <ShellFrame plan={<PlanLink />} account={<UserMenu />}>
    {children}
  </ShellFrame>
);

export default DashboardShell;
