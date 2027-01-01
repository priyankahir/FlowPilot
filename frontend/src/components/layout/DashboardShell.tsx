"use client";

import { useSignedInUser } from "@/features/auth/CurrentUserProvider";
import type { ReactNode } from "react";
import PlanLink from "./PlanLink";
import ShellFrame from "./ShellFrame";
import UserMenu from "./UserMenu";

const DashboardShell = ({ children }: { children: ReactNode }) => {
  const user = useSignedInUser();
  return (
    <ShellFrame plan={<PlanLink />} account={<UserMenu user={user} />}>
      {children}
    </ShellFrame>
  );
};

export default DashboardShell;
