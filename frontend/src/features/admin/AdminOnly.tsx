"use client";

import CardMessage from "@/components/common/CardMessage";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
    <Card>
      <CardMessage
        icon={ShieldX}
        title="This page is for admins"
        titleAs="h1"
        action={
          <Link href={RoutePaths.DASHBOARD} className={buttonVariants()}>
            Open the overview
          </Link>
        }
      >
        Your account does not have access to it.
      </CardMessage>
    </Card>
  );

export default AdminOnly;
