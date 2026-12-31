"use client";

import { showToast } from "@/components/feedback/showToast";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import { getApiErrorMessage } from "@/lib/apiError";
import Link from "next/link";
import { useCurrentUser, useLogout } from "./auth.service";

/** Sign-in links for visitors, or the account name and a sign-out button. */
const AccountActions = () => {
  const { data: user, isPending } = useCurrentUser();
  const logout = useLogout();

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
        <Button
          variant="outline"
          isLoading={logout.isPending}
          onClick={() =>
            logout.mutate(undefined, {
              onError: (error) => showToast("error", getApiErrorMessage(error)),
            })
          }
        >
          Sign out
        </Button>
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
