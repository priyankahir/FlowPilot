import { buttonVariants } from "@/components/ui/button";
import { RoutePaths } from "@/constants/routePaths";
import Link from "next/link";

const BackToBilling = () => (
  <Link
    href={RoutePaths.BILLING}
    className={buttonVariants({ variant: "outline" })}
  >
    Back to billing
  </Link>
);

export default BackToBilling;
