import { buttonVariants } from "@/components/ui/button";
import { RoutePaths } from "@/constants/routePaths";
import { Plus } from "lucide-react";
import Link from "next/link";

type LinkProps = { size?: "sm"; className?: string };

export const AddWebsiteLink = ({ size, className }: LinkProps) => (
  <Link
    href={RoutePaths.NEW_WEBSITE}
    className={buttonVariants({ size, className })}
  >
    <Plus className="size-4" aria-hidden />
    Add website
  </Link>
);

/** Takes the place of AddWebsiteLink while the plan has no place left. */
export const UpgradeLink = ({ size, className }: LinkProps) => (
  <Link
    href={RoutePaths.BILLING}
    className={buttonVariants({ variant: "outline", size, className })}
  >
    Upgrade to add more
  </Link>
);
