"use client";

import { Tooltip } from "@/components/ui/tooltip";
import { useCurrentUser } from "@/features/auth/auth.service";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ADMIN_SECTIONS,
  DASHBOARD_SECTIONS,
  isInSection,
  navItemVariants,
  type Section,
} from "./navigation";

type NavListProps = {
  title?: string;
  sections: Section[];
  isCollapsed: boolean;
};

/** The labels fade out by themselves in the narrow sidebar, where tooltips replace them. */
const NavList = ({ title, sections, isCollapsed }: NavListProps) => {
  const pathname = usePathname();

  return (
    <ul aria-label={title} className="space-y-1">
      {sections.map(({ label, href, icon: Icon }) => {
        const isActive = isInSection(pathname, href);
        return (
          <li key={href}>
            <Tooltip label={label} side="right" isDisabled={!isCollapsed}>
              <Link
                href={href}
                // Pages are rendered on request. Loaded ahead, they still open at once.
                prefetch
                aria-current={isActive ? "page" : undefined}
                className={navItemVariants({ isActive })}
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                <span className="transition-opacity rail:opacity-0">
                  {label}
                </span>
              </Link>
            </Tooltip>
          </li>
        );
      })}
    </ul>
  );
};

/** One navigation for everybody. Admins find their sections below their own account. */
const SidebarNav = ({ isCollapsed = false }: { isCollapsed?: boolean }) => {
  const { data: user } = useCurrentUser();

  return (
    <nav aria-label="Main">
      <NavList sections={DASHBOARD_SECTIONS} isCollapsed={isCollapsed} />
      {user?.role === "admin" && (
        <div className="mt-4 border-t border-(--border-default) pt-4">
          <p
            className="mb-1.5 px-2.5 text-xs font-medium whitespace-nowrap text-(--text-secondary) transition-opacity rail:opacity-0"
            aria-hidden
          >
            Admin
          </p>
          <NavList
            title="Admin"
            sections={ADMIN_SECTIONS}
            isCollapsed={isCollapsed}
          />
        </div>
      )}
    </nav>
  );
};

export default SidebarNav;
