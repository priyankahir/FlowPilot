"use client";

import { Tooltip } from "@/components/ui/tooltip";
import { useCurrentUser } from "@/features/auth/auth.service";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getSections, isInSection, navItemVariants } from "./navigation";

/** The labels fade out by themselves in the narrow sidebar, where tooltips replace them. */
const SidebarNav = ({ isCollapsed = false }: { isCollapsed?: boolean }) => {
  const pathname = usePathname();
  const { data: user } = useCurrentUser();
  const sections = getSections(pathname, user?.role === "admin");

  return (
    <nav aria-label="Main">
      <ul className="space-y-1">
        {sections.map(({ label, href, icon: Icon }) => {
          const isActive = isInSection(pathname, href);
          return (
            <li key={href}>
              <Tooltip label={label} side="right" isDisabled={!isCollapsed}>
                <Link
                  href={href}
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
    </nav>
  );
};

export default SidebarNav;
