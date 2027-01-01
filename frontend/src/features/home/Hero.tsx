import SessionActions from "@/features/auth/SessionActions";
import { Check } from "lucide-react";
import { Suspense } from "react";
import ProductPreview from "./ProductPreview";

const POINTS = [
  "Free plan with no time limit",
  "No card details needed",
  "Every plan is open to try",
];

/** The panel is dark in both themes. The preview lies over its edge and follows the theme. */
const Hero = () => (
  <div className="mx-auto w-full max-w-480">
    <div className="dark hero-panel rounded-2xl border border-(--border-default) px-5 pt-10 pb-44 text-center text-(--text-primary) sm:rounded-3xl sm:px-10 sm:pt-16 lg:pb-72">
      <h1 className="mx-auto max-w-3xl text-3xl font-semibold sm:text-4xl lg:text-5xl">
        Know what to fix on your website next
      </h1>
      <p className="mx-auto mt-5 max-w-2xl text-md text-balance text-(--text-secondary) sm:text-lg">
        FlowPilot audits your websites on a schedule. Each report scores SEO,
        performance, accessibility and technical health, and starts with the
        most urgent problem.
      </p>
      <div className="mt-7">
        <SessionActions />
      </div>
      <ul className="mt-6 grid justify-center gap-x-6 gap-y-2 text-(--text-secondary) sm:flex">
        {POINTS.map((point) => (
          <li key={point} className="flex items-center gap-2">
            <Check className="size-4 text-(--color-accent)" aria-hidden />
            {point}
          </li>
        ))}
      </ul>
    </div>
    <div className="animate-rise relative mx-auto -mt-32 max-w-6xl px-3 sm:px-8 lg:-mt-60 xl:px-0">
      {/* React starts it after the links above, in a task of its own. */}
      <Suspense>
        <ProductPreview />
      </Suspense>
    </div>
  </div>
);

export default Hero;
