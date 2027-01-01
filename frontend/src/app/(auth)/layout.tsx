import PublicHeader from "@/components/layout/PublicHeader";
import BrandPanel from "@/features/auth/BrandPanel";
import type { ReactNode } from "react";

const AuthLayout = ({ children }: { children: ReactNode }) => (
  <div className="flex min-h-dvh flex-col-reverse lg:grid lg:grid-cols-[44%_1fr]">
    <BrandPanel />
    <div className="flex flex-1 flex-col">
      <PublicHeader logoClassName="lg:hidden" />
      <main className="flex flex-1 justify-center px-4 pt-8 pb-12 sm:pt-16 lg:items-center lg:pt-6 lg:pb-22">
        {children}
      </main>
    </div>
  </div>
);

export default AuthLayout;
