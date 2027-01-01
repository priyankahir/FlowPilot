"use client";

import { Card, CardHeader } from "@/components/ui/card";
import { Tooltip } from "@/components/ui/tooltip";
import { formatShortDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Day } from "./admin.service";
import ChartFrame, { getAxisMax } from "./ChartFrame";

const SERIES = [
  { key: "completed", label: "Completed", color: "bg-(--chart-fill)" },
  { key: "failed", label: "Failed", color: "bg-(--danger-icon)" },
] as const;

const Legend = () => (
  <ul className="flex gap-4 text-xs text-(--text-secondary-strong)">
    {SERIES.map(({ key, label, color }) => (
      <li key={key} className="flex items-center gap-1.5">
        <span className={cn("size-2.5 rounded-xs", color)} aria-hidden />
        {label}
      </li>
    ))}
  </ul>
);

/** The whole height reacts to the pointer, because a bar can be very low. */
const Column = ({ day, max }: { day: Day; max: number }) => {
  const parts = SERIES.filter(({ key }) => day[key] > 0);
  return (
    <Tooltip
      side="top"
      label={`${formatShortDay(day.date)}: ${day.completed} completed, ${day.failed} failed`}
    >
      <div className="flex h-full min-w-0 flex-1 flex-col-reverse items-center gap-0.5 rounded-sm px-px hover:bg-(--bg-surface-hover)">
        {parts.map(({ key, color }, index) => (
          <div
            key={key}
            className={cn(
              "min-h-0.5 w-full max-w-6",
              color,
              index === parts.length - 1 && "rounded-t-sm",
            )}
            style={{ height: `${(day[key] / max) * 100}%` }}
          />
        ))}
      </div>
    </Tooltip>
  );
};

const AuditChart = ({ days }: { days: Day[] }) => {
  const max = getAxisMax(
    Math.max(...days.map(({ completed, failed }) => completed + failed)),
  );
  return (
    <Card>
      <CardHeader title="Audits per day" action={<Legend />} />
      <ChartFrame
        dates={days.map(({ date }) => date)}
        series={SERIES.map(({ key, label }) => ({
          label,
          values: days.map((day) => day[key]),
        }))}
        max={max}
      >
        <div className="relative flex h-full gap-0.5 pb-px">
          {days.map((day) => (
            <Column key={day.date} day={day} max={max} />
          ))}
        </div>
      </ChartFrame>
    </Card>
  );
};

export default AuditChart;
