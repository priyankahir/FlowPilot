"use client";

import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import Link from "next/link";
import { useCurrentUser } from "./auth.service";
import SignUpLinks from "./SignUpLinks";

/** The way back to the dashboard, or the links for visitors if the session has ended. */
const AccountActions = () => {
  const { data: user, isPending } = useCurrentUser();

  if (isPending) return <Skeleton className="mx-auto h-11 w-64" />;
  if (!user) return <SignUpLinks />;

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3">
      <Link
        href={RoutePaths.DASHBOARD}
        className={buttonVariants({ size: "lg" })}
      >
        Open dashboard
      </Link>
      <p className="min-w-0 wrap-break-word text-(--text-secondary-strong)">
        Signed in as{" "}
        <strong className="font-medium text-(--text-primary)">
          {user.name}
        </strong>
      </p>
    </div>
  );
};

export default AccountActions;
