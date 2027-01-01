"use client";

import Logo from "@/components/common/Logo";
import { Tooltip } from "@/components/ui/tooltip";
import { RoutePaths } from "@/constants/routePaths";
import { useSidebar } from "@/hooks/useSidebar";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { navItemVariants } from "./navigation";
import SidebarNav from "./SidebarNav";

/** Everything keeps its place while the width changes. Text fades and is cut off by the edge. */
const Sidebar = ({ plan }: { plan: ReactNode }) => {
  const { isCollapsed, toggleSidebar } = useSidebar();
  const toggleLabel = isCollapsed ? "Expand sidebar" : "Collapse sidebar";
  const ToggleIcon = isCollapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <aside className="fixed inset-y-0 left-0 hidden w-(--sidebar-width) flex-col overflow-hidden border-r border-(--border-default) bg-(--bg-sidebar) transition-[width] duration-(--duration-slow) lg:flex">
      <div className="flex h-(--header-height) shrink-0 items-center border-b border-(--border-default) px-4.75">
        <Link href={RoutePaths.DASHBOARD} className="rounded-md">
          <Logo />
        </Link>
      </div>
      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-3">
        <SidebarNav isCollapsed={isCollapsed} />
      </div>
      <div className="px-3 pb-3 transition-[opacity,visibility] rail:invisible rail:opacity-0">
        {plan}
      </div>
      <div className="border-t border-(--border-default) p-3">
        <Tooltip label={toggleLabel} side="right" isDisabled={!isCollapsed}>
          <button
            type="button"
            aria-label={toggleLabel}
            onClick={toggleSidebar}
            className={navItemVariants()}
          >
            <ToggleIcon className="size-5 shrink-0" aria-hidden />
            <span className="transition-opacity rail:opacity-0">Collapse</span>
          </button>
        </Tooltip>
      </div>
    </aside>
  );
};

export default Sidebar;
