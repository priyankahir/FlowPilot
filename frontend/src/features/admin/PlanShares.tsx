import { Card, CardHeader } from "@/components/ui/card";
import type { Stats } from "./admin.service";

const PlanShares = ({ plans }: Pick<Stats, "plans">) => {
  const total = plans.reduce((sum, { users }) => sum + users, 0);

  return (
    <Card className="space-y-4">
      <CardHeader title="Users by plan" />
      <ul className="space-y-4">
        {plans.map(({ id, users }) => {
          const share = total === 0 ? 0 : Math.round((users / total) * 100);
          return (
            <li key={id}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium capitalize">{id}</span>
                <span className="text-xs text-(--text-secondary) tabular-nums">
                  {share}%
                  <strong className="ml-2 text-sm font-semibold text-(--text-primary)">
                    {users}
                  </strong>
                </span>
              </div>
              <div
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-(--bg-muted)"
                aria-hidden
              >
                <div
                  className="h-full rounded-full bg-(--chart-fill)"
                  style={{ width: `${share}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
};

export default PlanShares;
