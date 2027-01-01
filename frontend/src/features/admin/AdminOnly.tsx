"use client";

import FullPageMessage from "@/components/feedback/FullPageMessage";
import { buttonVariants } from "@/components/ui/button";
import { RoutePaths } from "@/constants/routePaths";
import { useSignedInUser } from "@/features/auth/CurrentUserProvider";
import { ShieldX } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** Only for orientation. The API checks every request by itself. */
const AdminOnly = ({ children }: { children: ReactNode }) =>
  useSignedInUser().role === "admin" ? (
    children
  ) : (
    <FullPageMessage
      icon={ShieldX}
      title="This area is for admins"
      description="Your account does not have access to it."
      action={
        <Link href={RoutePaths.DASHBOARD} className={buttonVariants()}>
          Open your dashboard
        </Link>
      }
    />
  );

export default AdminOnly;
