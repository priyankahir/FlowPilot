"use client";

import { Detail, DetailList } from "@/components/common/DetailList";
import LoadError from "@/components/common/LoadError";
import PageHeading from "@/components/common/PageHeading";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import type { Plan } from "@/features/billing/billing.service";
import PlanGrid from "@/features/billing/PlanGrid";
import { formatPrice } from "@/lib/format";
import Link from "next/link";
import { useStats, type Stats } from "./admin.service";

const PlanSales = ({ plan, stats }: { plan: Plan; stats: Stats }) => {
  const sales = stats.plans.find(({ id }) => id === plan.id);
  if (!sales) return null;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-(--border-muted) bg-(--bg-surface-hover) px-3.5 py-3">
        <DetailList>
          <Detail label="Times purchased">
            {plan.price === 0 ? "Not for sale" : sales.purchases}
          </Detail>
          <Detail label="Revenue">
            {formatPrice(sales.revenue, stats.currency)}
          </Detail>
          <Detail label="Customers now">{sales.users}</Detail>
        </DetailList>
      </div>
      <Link
        href={`${RoutePaths.ADMIN_USERS}?plan=${plan.id}`}
        className={buttonVariants({ variant: "outline", fullWidth: true })}
      >
        See {plan.name} customers
      </Link>
    </div>
  );
};

const AdminPlans = () => {
  const { data, error, isFetching, refetch } = useStats();

  return (
    <>
      <PageHeading
        title="Plans"
        description="What every plan offers and how often it was purchased. A plan given by an admin is not a purchase."
      />
      {error && !data ? (
        <Card>
          <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
        </Card>
      ) : (
        <PlanGrid
          renderAction={(plan) =>
            data ? (
              <PlanSales plan={plan} stats={data} />
            ) : (
              <Skeleton className="h-50" />
            )
          }
        />
      )}
    </>
  );
};

export default AdminPlans;
