import Logo from "@/components/common/Logo";
import TextLink from "@/components/common/TextLink";
import ThemeToggle from "@/components/common/ThemeToggle";
import { RoutePaths } from "@/constants/routePaths";
import Link from "next/link";

/** Header of every page outside the dashboard. */
const PublicHeader = () => (
  <header className="flex items-center justify-between">
    <Link
      href={RoutePaths.HOME}
      className="rounded-lg focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:outline-none"
    >
      <Logo />
    </Link>
    <div className="flex items-center gap-4 sm:gap-6">
      <TextLink href={RoutePaths.PRICING} className="text-sm">
        Pricing
      </TextLink>
      <ThemeToggle />
    </div>
  </header>
);

export default PublicHeader;
