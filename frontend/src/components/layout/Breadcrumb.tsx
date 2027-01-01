"use client";

import { RoutePaths } from "@/constants/routePaths";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_SECTIONS, DASHBOARD_SECTIONS, isInSection } from "./navigation";

/** Below Websites, every address that is not a form belongs to one website or its audits. */
const getPageName = (pathname: string): string => {
  if (pathname === RoutePaths.NEW_WEBSITE) return "Add website";
  if (pathname === RoutePaths.CHECKOUT) return "Checkout";
  if (pathname.includes("/audits/")) return "Audit report";
  if (pathname.startsWith(RoutePaths.ADMIN_USERS)) return "User details";
  return "Website details";
};

const Breadcrumb = () => {
  const pathname = usePathname();
  const section = [...DASHBOARD_SECTIONS, ...ADMIN_SECTIONS].find(({ href }) =>
    isInSection(pathname, href),
  );
  if (!section) return null;

  const isSectionPage = pathname === section.href;
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-2 whitespace-nowrap">
        {!isSectionPage && (
          <li className="flex items-center gap-2">
            <Link
              href={section.href}
              className="rounded-sm text-(--text-secondary) transition-colors hover:text-(--text-primary)"
            >
              {section.label}
            </Link>
            <span className="text-(--text-muted)" aria-hidden>
              /
            </span>
          </li>
        )}
        <li aria-current="page" className="font-medium">
          {isSectionPage ? section.label : getPageName(pathname)}
        </li>
      </ol>
    </nav>
  );
};

export default Breadcrumb;
