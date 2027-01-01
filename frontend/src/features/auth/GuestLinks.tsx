import { buttonVariants } from "@/components/ui/button";
import { RoutePaths } from "@/constants/routePaths";
import { cn } from "@/lib/utils";
import Link from "next/link";

/** For visitors, at the end of the header on the public pages. */
const GuestLinks = () => (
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

export default GuestLinks;
