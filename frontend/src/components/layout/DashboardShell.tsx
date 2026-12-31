import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { RoutePaths } from "@/constants/routePaths";
import Link from "next/link";
import type { ReactNode } from "react";
import MobileNav from "./MobileNav";
import SidebarNav from "./SidebarNav";
import UserMenu from "./UserMenu";

const DashboardShell = ({ children }: { children: ReactNode }) => (
  <div className="min-h-dvh lg:pl-64">
    <a
      href="#content"
      className="sr-only z-50 rounded-lg bg-(--bg-surface) px-4 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      Skip to content
    </a>
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-6 border-r border-(--border-muted) bg-(--bg-page) p-4 lg:flex">
      <Link
        href={RoutePaths.DASHBOARD}
        className="flex h-10 items-center rounded-lg px-1 focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:outline-none"
      >
        <Logo />
      </Link>
      <SidebarNav />
    </aside>
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-(--border-muted) bg-(--bg-page) px-4 lg:px-8">
      <div className="lg:hidden">
        <MobileNav />
      </div>
      <div className="ml-auto flex items-center gap-3">
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
    <main
      id="content"
      tabIndex={-1}
      className="mx-auto w-full max-w-5xl px-4 py-8 focus:outline-none lg:px-8"
    >
      {children}
    </main>
  </div>
);

export default DashboardShell;
