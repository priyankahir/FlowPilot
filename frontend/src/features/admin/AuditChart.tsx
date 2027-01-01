"use client";

import { Card, CardHeader } from "@/components/ui/card";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { AuditDay } from "./admin.service";

const SERIES = [
  { key: "completed", label: "Completed", color: "bg-(--chart-fill)" },
  { key: "failed", label: "Failed", color: "bg-(--danger-icon)" },
] as const;

/** A round number above the highest day, whose half is a whole number too. */
export const getAxisMax = (highest: number): number => {
  for (let unit = 1; ; unit *= 10) {
    const max = [2, 4, 6, 10].find((step) => step * unit >= highest);
    if (max) return max * unit;
  }
};

const formatDay = (date: string): string =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(date));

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
const Column = ({ day, max }: { day: AuditDay; max: number }) => {
  const parts = SERIES.filter(({ key }) => day[key] > 0);
  return (
    <Tooltip
      side="top"
      label={`${formatDay(day.date)}: ${day.completed} completed, ${day.failed} failed`}
    >
      <div className="group flex h-full min-w-0 flex-1 flex-col-reverse items-center gap-0.5 rounded-sm px-px hover:bg-(--bg-surface-hover)">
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

const Numbers = ({ days }: { days: AuditDay[] }) => (
  <details className="mt-4">
    <summary className="w-fit cursor-pointer rounded-sm py-1 text-xs font-medium text-(--text-link)">
      Show the numbers
    </summary>
    <table className="mt-2 w-full text-left text-xs tabular-nums">
      <thead className="text-(--text-secondary)">
        <tr>
          <th scope="col" className="py-1.5 font-medium">
            Day
          </th>
          {SERIES.map(({ key, label }) => (
            <th key={key} scope="col" className="py-1.5 text-right font-medium">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-(--border-muted)">
        {days.toReversed().map((day) => (
          <tr key={day.date}>
            <th scope="row" className="py-1.5 font-normal">
              {formatDay(day.date)}
            </th>
            {SERIES.map(({ key }) => (
              <td key={key} className="py-1.5 text-right">
                {day[key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </details>
);

/** The table below holds the same numbers for everybody who cannot see or point at the bars. */
const AuditChart = ({ days }: { days: AuditDay[] }) => {
  const max = getAxisMax(
    Math.max(...days.map(({ completed, failed }) => completed + failed)),
  );

  return (
    <Card>
      <CardHeader title="Audits per day" action={<Legend />} />
      <div className="mt-5 flex gap-3" aria-hidden>
        <ul className="flex h-44 flex-col justify-between text-right text-xs text-(--text-secondary) tabular-nums">
          {[max, max / 2, 0].map((value) => (
            <li key={value} className="-my-2 h-4.5">
              {value}
            </li>
          ))}
        </ul>
        <div className="min-w-0 flex-1">
          <div className="relative h-44">
            <div className="absolute inset-0 flex flex-col justify-between *:h-px *:bg-(--border-muted) *:last:bg-(--border-default)">
              <div />
              <div />
              <div />
            </div>
            <div className="relative flex h-full gap-0.5 pb-px">
              {days.map((day) => (
                <Column key={day.date} day={day} max={max} />
              ))}
            </div>
          </div>
          <div className="mt-2 flex justify-between text-xs text-(--text-secondary)">
            {[days[0], days.at(-1)].map(
              (day) => day && <span key={day.date}>{formatDay(day.date)}</span>,
            )}
          </div>
        </div>
      </div>
      <Numbers days={days} />
    </Card>
  );
};

export default AuditChart;
