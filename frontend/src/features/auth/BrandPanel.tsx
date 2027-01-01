import Logo, { LogoMark } from "@/components/common/Logo";
import { RoutePaths } from "@/constants/routePaths";
import { CreditCard, Globe, ListChecks } from "lucide-react";
import Link from "next/link";

const POINTS = [
  {
    icon: Globe,
    title: "Your websites in one place",
    text: "Each one keeps its own audit schedule.",
  },
  {
    icon: CreditCard,
    title: "Every plan is open to try",
    text: "Payments are simulated, so no money moves.",
  },
  {
    icon: ListChecks,
    title: "Reports in order of urgency",
    text: "Each problem comes with a way to fix it.",
  },
];

/** Beside the form on a desktop, a band below it on a tablet, left out on a phone. */
const BrandPanel = () => (
  <div className="dark midnight-panel relative hidden overflow-hidden text-(--text-primary) sm:block lg:flex lg:flex-col lg:px-10 xl:px-14 2xl:px-24">
    <LogoMark className="absolute -right-10 -bottom-16 hidden h-72 opacity-6 lg:block 2xl:h-96" />
    <div className="hidden h-16 shrink-0 items-center lg:flex">
      <Link href={RoutePaths.HOME} className="rounded-md">
        <Logo />
      </Link>
    </div>
    <div className="relative px-6 py-8 lg:my-auto lg:px-0 lg:pb-24">
      <p className="text-2xl font-semibold text-balance lg:max-w-md lg:text-3xl xl:text-4xl">
        Know what to fix on your website next
      </p>
      <ul className="mt-6 grid gap-6 sm:grid-cols-3 lg:mt-10 lg:max-w-md lg:grid-cols-1">
        {POINTS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="lg:flex lg:gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-(--border-default) bg-(--bg-muted) text-(--color-accent)">
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="mt-3 lg:mt-0">
              <p className="font-medium">{title}</p>
              <p className="text-(--text-secondary)">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  </div>
);

export default BrandPanel;
