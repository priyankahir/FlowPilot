"use client";

import { RoutePaths } from "@/constants/routePaths";
import { cn } from "@/lib/utils";
import { CreditCard, Globe, LayoutDashboard, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { label: "Overview", href: RoutePaths.DASHBOARD, icon: LayoutDashboard },
  { label: "Websites", href: RoutePaths.WEBSITES, icon: Globe },
  { label: "Billing", href: RoutePaths.BILLING, icon: CreditCard },
  { label: "Settings", href: RoutePaths.SETTINGS, icon: Settings },
];

/** Overview is the parent of every other page, so only an exact match counts. */
const isActivePath = (pathname: string, href: string) =>
  pathname === href ||
  (href !== RoutePaths.DASHBOARD && pathname.startsWith(`${href}/`));

const SidebarNav = ({ onNavigate }: { onNavigate?: () => void }) => {
  const pathname = usePathname();

  return (
    <nav aria-label="Main">
      <ul className="space-y-1">
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const isActive = isActivePath(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  "focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:outline-none",
                  isActive
                    ? "bg-(--color-primary-subtle) text-(--text-link)"
                    : "text-(--text-secondary) hover:bg-(--bg-surface-hover) hover:text-(--text-primary)",
                )}
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default SidebarNav;
