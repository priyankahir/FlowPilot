import { RoutePaths } from "@/constants/routePaths";
import { cva } from "class-variance-authority";
import { CreditCard, Globe, LayoutDashboard, Settings } from "lucide-react";

export const SECTIONS = [
  { label: "Overview", href: RoutePaths.DASHBOARD, icon: LayoutDashboard },
  { label: "Websites", href: RoutePaths.WEBSITES, icon: Globe },
  { label: "Billing", href: RoutePaths.BILLING, icon: CreditCard },
  { label: "Settings", href: RoutePaths.SETTINGS, icon: Settings },
];

/** Overview is the parent of every other page, so only an exact match counts. */
export const isInSection = (pathname: string, href: string) =>
  pathname === href ||
  (href !== RoutePaths.DASHBOARD && pathname.startsWith(`${href}/`));

/** The padding puts the icon in the middle of the narrow sidebar, so it never has to move. */
export const navItemVariants = cva(
  "flex h-(--control-height) w-full cursor-pointer items-center gap-3 overflow-hidden rounded-lg px-2.5 text-sm font-medium whitespace-nowrap transition-colors",
  {
    variants: {
      isActive: {
        true: "bg-(--color-primary-subtle) text-(--text-link)",
        false:
          "text-(--text-secondary) hover:bg-(--bg-muted) hover:text-(--text-primary)",
      },
    },
    defaultVariants: { isActive: false },
  },
);
