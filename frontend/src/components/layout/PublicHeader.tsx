import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { buttonVariants } from "@/components/ui/button";
import { RoutePaths } from "@/constants/routePaths";
import { cn } from "@/lib/utils";
import Link from "next/link";
import type { ReactNode } from "react";

type PublicHeaderProps = {
  logoClassName?: string;
  accountLinks?: ReactNode;
};

const PublicHeader = ({ logoClassName, accountLinks }: PublicHeaderProps) => (
  <header className="px-4 sm:px-6 xl:px-8">
    <div className="mx-auto flex h-16 max-w-6xl items-center">
      <Link
        href={RoutePaths.HOME}
        className={cn(
          "flex h-(--control-height) items-center rounded-md",
          logoClassName,
        )}
      >
        <Logo />
      </Link>
      <div
        className={cn(
          "ml-auto flex items-center",
          accountLinks ? "sm:gap-1" : "-mr-3 lg:-mr-2",
        )}
      >
        <Link
          href={RoutePaths.PRICING}
          className={cn(buttonVariants({ variant: "ghost" }), "max-sm:px-2")}
        >
          Pricing
        </Link>
        <ThemeToggle />
        {accountLinks}
      </div>
    </div>
  </header>
);

export default PublicHeader;
