"use client";

import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import Link from "next/link";
import { useCurrentUser } from "./auth.service";

/** Sign-in links for visitors, or the way back to the dashboard. */
const AccountActions = () => {
  const { data: user, isPending } = useCurrentUser();

  if (isPending) return <Skeleton className="h-11 w-64" />;

  if (user) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <p className="min-w-0 text-sm wrap-break-word text-(--text-secondary)">
          Signed in as{" "}
          <strong className="font-medium text-(--text-primary)">
            {user.name}
          </strong>
        </p>
        <Link
          href={RoutePaths.DASHBOARD}
          className={buttonVariants({ size: "lg" })}
        >
          Open dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Link
        href={RoutePaths.REGISTER}
        className={buttonVariants({ size: "lg" })}
      >
        Create account
      </Link>
      <Link
        href={RoutePaths.LOGIN}
        className={buttonVariants({ variant: "outline", size: "lg" })}
      >
        Sign in
      </Link>
    </div>
  );
};

export default AccountActions;
