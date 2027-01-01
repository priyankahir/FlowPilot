import { RoutePaths } from "@/constants/routePaths";
import { cva } from "class-variance-authority";
import {
  ArrowLeft,
  ChartColumn,
  CreditCard,
  Globe,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

type Section = { label: string; href: string; icon: LucideIcon };

export const DASHBOARD_SECTIONS: Section[] = [
  { label: "Overview", href: RoutePaths.DASHBOARD, icon: LayoutDashboard },
  { label: "Websites", href: RoutePaths.WEBSITES, icon: Globe },
  { label: "Billing", href: RoutePaths.BILLING, icon: CreditCard },
  { label: "Settings", href: RoutePaths.SETTINGS, icon: Settings },
];

const ADMIN_LINK: Section = {
  label: "Admin",
  href: RoutePaths.ADMIN,
  icon: ShieldCheck,
};

const ADMIN_SECTIONS: Section[] = [
  { label: "Admin overview", href: RoutePaths.ADMIN, icon: ChartColumn },
  { label: "Users", href: RoutePaths.ADMIN_USERS, icon: Users },
  { label: "My dashboard", href: RoutePaths.DASHBOARD, icon: ArrowLeft },
];

/** The two areas have a navigation of their own, and admins can change between them. */
export const getSections = (pathname: string, isAdmin = false): Section[] => {
  if (pathname.startsWith(RoutePaths.ADMIN)) return ADMIN_SECTIONS;
  return isAdmin ? [...DASHBOARD_SECTIONS, ADMIN_LINK] : DASHBOARD_SECTIONS;
};

/** An overview is the parent of every other page, so only an exact match counts. */
const OVERVIEWS: string[] = [RoutePaths.DASHBOARD, RoutePaths.ADMIN];

export const isInSection = (pathname: string, href: string) =>
  pathname === href ||
  (!OVERVIEWS.includes(href) && pathname.startsWith(`${href}/`));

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
