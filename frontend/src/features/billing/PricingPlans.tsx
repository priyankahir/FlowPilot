"use client";

import { buttonVariants } from "@/components/ui/button";
import { RoutePaths } from "@/constants/routePaths";
import Link from "next/link";
import PlanGrid from "./PlanGrid";

/** Paid plans have no button until they can be bought. */
const PricingPlans = () => (
  <PlanGrid
    renderAction={(plan) =>
      plan.price === 0 ? (
        <Link
          href={RoutePaths.REGISTER}
          className={buttonVariants({ fullWidth: true })}
        >
          Start for free
        </Link>
      ) : (
        <p className="flex h-10 items-center justify-center text-sm text-(--text-secondary)">
          Not on sale yet
        </p>
      )
    }
  />
);

export default PricingPlans;
