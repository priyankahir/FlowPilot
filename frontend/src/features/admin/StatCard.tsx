import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

const WIDTH = 100;
const HEIGHT = 32;

/** Only the shape of the days. The large charts have the numbers. */
const Sparkline = ({ values }: { values: number[] }) => {
  const max = Math.max(...values, 1);
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * WIDTH;
    return `${x},${HEIGHT - 1 - (value / max) * (HEIGHT - 2)}`;
  });
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      className="h-9 w-full text-(--chart-fill)"
      aria-hidden
    >
      <polygon
        points={`0,${HEIGHT} ${points.join(" ")} ${WIDTH},${HEIGHT}`}
        className="fill-current opacity-12"
      />
      <polyline
        points={points.join(" ")}
        fill="none"
        strokeWidth="1.5"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className="stroke-current"
      />
    </svg>
  );
};

/** Compared with the 30 days before. Nothing to compare with is not a change. */
const Change = ({ now, before }: { now: number; before: number }) => {
  if (before === 0) return null;
  const percent = Math.round(((now - before) / before) * 100);
  const isUp = percent >= 0;
  const Icon = isUp ? TrendingUp : TrendingDown;
  return (
    <span
      title="Compared with the 30 days before"
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums",
        isUp
          ? "bg-(--success-bg) text-(--success-text)"
          : "bg-(--danger-bg) text-(--danger-text)",
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {isUp && "+"}
      {percent}%
      <span className="sr-only"> compared with the 30 days before</span>
    </span>
  );
};

type StatCardProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  change?: { now: number; before: number };
  /** One number for each day, or a picture of your own as children. */
  trend?: number[];
  note: string;
  children?: ReactNode;
};

const StatCard = ({
  icon: Icon,
  label,
  value,
  change,
  trend,
  note,
  children,
}: StatCardProps) => (
  <Card className="flex flex-col">
    <div className="flex items-center justify-between gap-3">
      <h2 className="font-medium text-(--text-secondary-strong)">{label}</h2>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-(--info-bg) text-(--info-icon)">
        <Icon className="size-4" aria-hidden />
      </span>
    </div>
    <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1">
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
      {change && <Change {...change} />}
    </p>
    <p className="mt-0.5 text-xs text-(--text-secondary)">{note}</p>
    <div className="mt-auto flex min-h-13 flex-col justify-end pt-4">
      {trend ? <Sparkline values={trend} /> : children}
    </div>
  </Card>
);

export default StatCard;
