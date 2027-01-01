import { LogoMark } from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { RoutePaths } from "@/constants/routePaths";
import Link from "next/link";
import type { ReactNode } from "react";
import Breadcrumb from "./Breadcrumb";
import MobileNav from "./MobileNav";
import Sidebar from "./Sidebar";

type ShellFrameProps = {
  /** Everything that is only known once the account has loaded. */
  plan: ReactNode;
  account: ReactNode;
  children: ReactNode;
};

/** Shared by the dashboard and its loading state, so nothing moves between them. */
const ShellFrame = ({ plan, account, children }: ShellFrameProps) => (
  <div className="min-h-dvh transition-[padding] duration-(--duration-slow) lg:pl-(--sidebar-width)">
    <a
      href="#content"
      className="sr-only z-50 rounded-lg bg-(--bg-surface) font-medium shadow-(--shadow-float) focus:not-sr-only focus:fixed focus:top-2 focus:left-3 focus:px-4 focus:py-2"
    >
      Skip to content
    </a>
    <Sidebar plan={plan} />
    <header className="sticky top-0 z-30 h-(--header-height) border-b border-(--border-default) bg-(--bg-header) backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-480 items-center gap-2 px-4 sm:px-6 xl:px-8">
        <div className="flex items-center lg:hidden">
          <MobileNav plan={plan} />
          <Link
            href={RoutePaths.DASHBOARD}
            aria-label="FlowPilot"
            className="flex h-(--control-height) items-center rounded-md px-2"
          >
            <LogoMark />
          </Link>
        </div>
        <div className="hidden sm:block">
          <Breadcrumb />
        </div>
        {/* The buttons have no visible edge, so their content ends where the page ends. */}
        <div className="-mr-2 ml-auto flex items-center gap-1 lg:-mr-2.5">
          <ThemeToggle />
          {account}
        </div>
      </div>
    </header>
    {/* Pages follow the width that the sidebar leaves them, not the width of the window. */}
    <main
      id="content"
      tabIndex={-1}
      className="@container/main mx-auto w-full max-w-480 px-4 py-6 focus:outline-none sm:px-6 xl:px-8"
    >
      {children}
    </main>
  </div>
);

export default ShellFrame;
