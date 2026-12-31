import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import AccountActions from "@/features/auth/AccountActions";
import SystemStatusCard from "@/features/system-status/SystemStatusCard";

/** Interim page: replaced by the (marketing) landing page once there is a product to show. */
const HomePage = () => (
  <div className="app-background flex min-h-dvh flex-col px-4 py-6 lg:px-8">
    <header className="flex items-center justify-between">
      <Logo />
      <ThemeToggle />
    </header>
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-8 py-12">
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Know what to fix on your website next
        </h1>
        <p className="text-(--text-secondary)">
          FlowPilot is being built to audit websites on a schedule and turn the
          results into prioritised recommendations. You can create an account
          today; audits are not available yet.
        </p>
      </div>
      <AccountActions />
      <SystemStatusCard />
    </main>
  </div>
);

export default HomePage;
