"use client";

import { useSession } from "@/features/auth/CurrentUserProvider";
import type { ReactNode } from "react";
import PlanLink from "./PlanLink";
import ShellFrame from "./ShellFrame";
import UserMenu from "./UserMenu";

const DashboardShell = ({ children }: { children: ReactNode }) => {
  const { user, logout } = useSession();
  return (
    <ShellFrame
      plan={user.role !== "admin" && <PlanLink />}
      account={<UserMenu user={user} logout={logout} />}
    >
      {children}
    </ShellFrame>
  );
};

export default DashboardShell;
