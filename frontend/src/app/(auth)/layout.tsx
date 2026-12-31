import PublicHeader from "@/components/layout/PublicHeader";
import type { ReactNode } from "react";

const AuthLayout = ({ children }: { children: ReactNode }) => (
  <div className="app-background flex min-h-dvh flex-col px-4 py-6 lg:px-8">
    <PublicHeader />
    <main className="flex flex-1 items-center justify-center py-10">
      {children}
    </main>
  </div>
);

export default AuthLayout;
