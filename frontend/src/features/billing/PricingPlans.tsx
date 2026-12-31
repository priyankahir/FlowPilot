"use client";

import { buttonVariants } from "@/components/ui/button";
import { getCheckoutPath, RoutePaths } from "@/constants/routePaths";
import Link from "next/link";
import PlanGrid from "./PlanGrid";

/** Visitors reach the checkout through the sign-in page, which returns them to it. */
const PricingPlans = () => (
  <PlanGrid
    renderAction={(plan) =>
      plan.price === 0 ? (
        <Link
          href={RoutePaths.REGISTER}
          className={buttonVariants({ variant: "outline", fullWidth: true })}
        >
          Start for free
        </Link>
      ) : (
        <Link
          href={getCheckoutPath(plan.id)}
          // A redirect fetched ahead for a visitor would still apply after sign-in.
          prefetch={false}
          className={buttonVariants({ fullWidth: true })}
        >
          Choose {plan.name}
        </Link>
      )
    }
  />
);

export default PricingPlans;
