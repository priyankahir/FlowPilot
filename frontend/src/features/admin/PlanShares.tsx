import { Card, CardHeader } from "@/components/ui/card";
import type { PlanId } from "@/features/billing/billing.service";
import { cn } from "@/lib/utils";
import type { Stats } from "./admin.service";
import { getPlanName } from "./UserBadges";

const RADIUS = 42;
/** Of the circle, between two parts. */
const GAP = 1.5;

const COLORS: Record<PlanId, string> = {
  free: "text-(--text-muted)",
  pro: "text-(--chart-fill)",
  business: "text-(--color-primary)",
};

const getShare = (users: number, total: number): number =>
  total === 0 ? 0 : (users / total) * 100;

const Ring = ({ plans, total }: Pick<Stats, "plans"> & { total: number }) => {
  const shown = plans.filter(({ users }) => users > 0);
  const gap = shown.length > 1 ? GAP : 0;
  return (
    <svg viewBox="0 0 100 100" className="size-full -rotate-90">
      {shown.map(({ id, users }, index) => {
        const before = shown
          .slice(0, index)
          .reduce((sum, plan) => sum + plan.users, 0);
        const length = Math.max(getShare(users, total) - gap, 0.5);
        return (
          <circle
            key={id}
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            strokeWidth="11"
            pathLength="100"
            strokeDasharray={`${length} ${100 - length}`}
            strokeDashoffset={-getShare(before, total)}
            className={cn("stroke-current", COLORS[id])}
          />
        );
      })}
    </svg>
  );
};

const PlanShares = ({ plans }: Pick<Stats, "plans">) => {
  const total = plans.reduce((sum, { users }) => sum + users, 0);

  return (
    <Card className="space-y-4">
      <CardHeader title="Users by plan" />
      <div className="flex items-center gap-5">
        <div className="relative size-24 shrink-0" aria-hidden>
          <Ring plans={plans} total={total} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-semibold tabular-nums">{total}</span>
            <span className="text-xs text-(--text-secondary)">users</span>
          </div>
        </div>
        <ul className="min-w-0 flex-1 space-y-2.5">
          {plans.map(({ id, users }) => (
            <li key={id} className="flex items-center gap-2">
              <span
                className={cn(
                  "size-2.5 shrink-0 rounded-xs bg-current",
                  COLORS[id],
                )}
                aria-hidden
              />
              <span className="flex-1">{getPlanName(id)}</span>
              <span className="text-xs text-(--text-secondary) tabular-nums @max-sm/main:hidden">
                {Math.round(getShare(users, total))}%
              </span>
              <strong className="min-w-6 text-right font-semibold tabular-nums">
                {users}
              </strong>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
};

export default PlanShares;
