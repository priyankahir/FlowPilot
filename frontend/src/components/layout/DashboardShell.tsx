import type { ReactNode } from "react";
import PlanLink from "./PlanLink";
import ShellFrame from "./ShellFrame";
import UserMenu from "./UserMenu";

type DashboardShellProps = {
  /** Left out in the admin area, which is not about a plan. */
  plan?: ReactNode;
  children: ReactNode;
};

const DashboardShell = ({
  plan = <PlanLink />,
  children,
}: DashboardShellProps) => (
  <ShellFrame plan={plan} account={<UserMenu />}>
    {children}
  </ShellFrame>
);

export default DashboardShell;
