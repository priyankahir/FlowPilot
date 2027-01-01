"use client";

import UserMenu from "@/components/layout/UserMenu";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useCurrentUser, useLogout } from "./auth.service";
import GuestLinks from "./GuestLinks";

const HeaderAccount = () => {
  const { data: user, isPending } = useCurrentUser();
  const logout = useLogout();

  if (isPending) return <Skeleton className="h-9 w-12 sm:w-56" />;
  if (!user) return <GuestLinks />;

  return (
    <>
      <Link
        href={RoutePaths.DASHBOARD}
        className={cn(buttonVariants(), "max-sm:hidden")}
      >
        Dashboard
      </Link>
      <UserMenu user={user} logout={logout} />
    </>
  );
};

export default HeaderAccount;
