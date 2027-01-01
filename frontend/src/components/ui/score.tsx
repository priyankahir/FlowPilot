import { cn } from "@/lib/utils";
import { Badge } from "./badge";

/** The limits that Lighthouse uses, which many people know. */
const getRating = (score: number) => {
  if (score >= 90) {
    return {
      label: "Good",
      variant: "success",
      color: "text-(--success-icon)",
    } as const;
  }
  if (score >= 50) {
    return {
      label: "Needs work",
      variant: "warning",
      color: "text-(--warning-icon)",
    } as const;
  }
  return {
    label: "Poor",
    variant: "danger",
    color: "text-(--danger-icon)",
  } as const;
};

type ScoreProps = { score: number; className?: string };

const ScoreBadge = ({ score, className }: ScoreProps) => (
  <Badge
    variant={getRating(score).variant}
    className={cn("min-w-9 justify-center tabular-nums", className)}
  >
    <span className="sr-only">Score </span>
    {score}
  </Badge>
);

/** The colour is also written out, as the rating next to the bar. */
const ScoreBar = ({ label, score }: { label: string; score: number }) => {
  const { color, label: rating } = getRating(score);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{label}</span>
        <span className="text-xs text-(--text-secondary)">
          {rating}
          <strong className="ml-2 text-sm font-semibold text-(--text-primary) tabular-nums">
            {score}
          </strong>
        </span>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-(--border-default)"
        aria-hidden
      >
        <div
          className={cn("h-full rounded-full bg-current", color)}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
};

const RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const ScoreRing = ({ score, className }: ScoreProps) => {
  const { color, label } = getRating(score);
  return (
    <div
      role="img"
      aria-label={`Score ${score} of 100: ${label}`}
      className={cn("relative size-32 shrink-0", className)}
    >
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          strokeWidth="7"
          className="stroke-(--border-default)"
        />
        {score > 0 && (
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${(score / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            className={cn("stroke-current", color)}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold tabular-nums">{score}</span>
        <span className="text-xs text-(--text-secondary)">{label}</span>
      </div>
    </div>
  );
};

export { ScoreBadge, ScoreBar, ScoreRing };
