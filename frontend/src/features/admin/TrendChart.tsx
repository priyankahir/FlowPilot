"use client";

import { Tooltip } from "@/components/ui/tooltip";
import { formatShortDay } from "@/lib/format";
import { useId } from "react";
import ChartFrame, { getAxisMax } from "./ChartFrame";

type TrendChartProps = {
  /** What is counted, such as "New users". */
  label: string;
  dates: string[];
  values: number[];
  format?: (value: number) => string;
  /** The smallest unit that makes sense on the axis. */
  unit?: number;
};

/** One line over the days. The pointer finds a day anywhere above or below it. */
const TrendChart = ({
  label,
  dates,
  values,
  format = String,
  unit = 1,
}: TrendChartProps) => {
  const gradientId = useId();
  const max = getAxisMax(Math.max(...values) / unit) * unit;
  // In the middle of its day, where the pointer finds it.
  const points = values
    .map(
      (value, index) =>
        `${((index + 0.5) / values.length) * 100},${100 - (value / max) * 100}`,
    )
    .join(" ");
  const inset = 50 / values.length;

  return (
    <ChartFrame
      dates={dates}
      series={[{ label, values }]}
      max={max}
      format={format}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible text-(--chart-fill)"
      >
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.02" />
        </linearGradient>
        <polygon
          points={`${inset},100 ${points} ${100 - inset},100`}
          fill={`url(#${gradientId})`}
        />
        <polyline
          points={points}
          fill="none"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="stroke-current"
        />
      </svg>
      <div className="relative flex h-full">
        {dates.map((date, index) => {
          const value = values[index] ?? 0;
          return (
            <Tooltip
              key={date}
              side="top"
              label={`${formatShortDay(date)}: ${format(value)}`}
            >
              <div className="group relative h-full flex-1">
                <div className="absolute inset-y-0 left-1/2 w-px bg-(--text-muted) opacity-0 group-hover:opacity-60" />
                <div
                  className="absolute left-1/2 size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-(--bg-surface) bg-(--chart-fill) opacity-0 group-hover:opacity-100"
                  style={{ bottom: `${(value / max) * 100}%` }}
                />
              </div>
            </Tooltip>
          );
        })}
      </div>
    </ChartFrame>
  );
};

export default TrendChart;
