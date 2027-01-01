"use client";

import UserMenu from "@/components/layout/UserMenu";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useCurrentUser } from "./auth.service";
import GuestLinks from "./GuestLinks";

/** Who is signed in, or the links for visitors if the session has ended. */
const HeaderAccount = () => {
  const { data: user, isPending } = useCurrentUser();

  if (isPending) return <Skeleton className="h-9 w-12 sm:w-56" />;
  if (!user) return <GuestLinks />;

  return (
    <>
      {/* On a phone there is only room for the menu, which has the same link. */}
      <Link
        href={RoutePaths.DASHBOARD}
        className={cn(buttonVariants(), "max-sm:hidden")}
      >
        Dashboard
      </Link>
      <UserMenu user={user} />
    </>
  );
};

export default HeaderAccount;
