import { buttonVariants } from "@/components/ui/button";
import { RoutePaths } from "@/constants/routePaths";
import { cn } from "@/lib/utils";
import Link from "next/link";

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
