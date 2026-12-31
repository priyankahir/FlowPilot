import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { RoutePaths } from "@/constants/routePaths";
import Link from "next/link";
import type { ReactNode } from "react";

const AuthLayout = ({ children }: { children: ReactNode }) => (
  <div className="app-background flex min-h-dvh flex-col px-4 py-6 lg:px-8">
    <header className="flex items-center justify-between">
      <Link
        href={RoutePaths.HOME}
        className="rounded-lg focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:outline-none"
      >
        <Logo />
      </Link>
      <ThemeToggle />
    </header>
    <main className="flex flex-1 items-center justify-center py-10">
      {children}
    </main>
  </div>
);

export default AuthLayout;
