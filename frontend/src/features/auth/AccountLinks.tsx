import { buttonVariants } from "@/components/ui/button";
import { RoutePaths } from "@/constants/routePaths";
import { hasSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import Link from "next/link";

/** The end of the header on the public pages. */
const AccountLinks = async () => {
  if (await hasSession()) {
    return (
      <Link href={RoutePaths.DASHBOARD} className={buttonVariants()}>
        Dashboard
      </Link>
    );
  }

  return (
    <>
      <Link
        href={RoutePaths.LOGIN}
        className={cn(
          buttonVariants({ variant: "ghost" }),
          "max-sm:-mr-2 max-sm:px-2",
        )}
      >
        Sign in
      </Link>
      <Link
        href={RoutePaths.REGISTER}
        className={cn(buttonVariants(), "max-sm:hidden")}
      >
        Create account
      </Link>
    </>
  );
};

export default AccountLinks;
