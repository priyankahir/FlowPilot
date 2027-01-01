import Logo from "@/components/common/Logo";
import { RoutePaths } from "@/constants/routePaths";
import LazySystemStatus from "@/features/system-status/LazySystemStatus";
import Link from "next/link";

const GROUPS = [
  {
    title: "Product",
    links: [
      { label: "How it works", href: `${RoutePaths.HOME}#how-it-works` },
      { label: "Pricing", href: RoutePaths.PRICING },
      { label: "Questions", href: `${RoutePaths.HOME}#questions` },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Create account", href: RoutePaths.REGISTER },
      { label: "Sign in", href: RoutePaths.LOGIN },
      { label: "Forgot password", href: RoutePaths.FORGOT_PASSWORD },
    ],
  },
];

/** Links and the live state of the system, below every public page with a PublicFrame. */
const PublicFooter = () => (
  <footer className="border-t border-(--border-default) bg-(--bg-sidebar) px-4 text-(--text-secondary-strong) sm:px-6 xl:px-8">
    <div className="mx-auto max-w-6xl">
      <div className="grid grid-cols-2 gap-x-6 gap-y-8 py-10 sm:grid-cols-[2fr_1fr_1fr] sm:py-12">
        <div className="text-(--text-primary) max-sm:col-span-2">
          <Logo />
          <p className="mt-3 max-w-xs text-(--text-secondary-strong)">
            Your websites in one list, each with its own audit schedule.
          </p>
        </div>
        {GROUPS.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <p className="font-medium text-(--text-primary)">{title}</p>
            <ul className="mt-1.5">
              {links.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="inline-block rounded-sm py-1.5 transition-colors hover:text-(--text-primary)"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-(--border-muted) py-3">
        <LazySystemStatus />
      </div>
    </div>
  </footer>
);

export default PublicFooter;
