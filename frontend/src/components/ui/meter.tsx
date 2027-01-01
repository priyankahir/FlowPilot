import { cn } from "@/lib/utils";

const MAX_SEGMENTS = 20;

type MeterProps = {
  label: string;
  value: number;
  max: number;
  className?: string;
};

const Meter = ({ label, value, max, className }: MeterProps) => {
  const segments = Math.min(max, MAX_SEGMENTS);
  const filled = Math.round((value / max) * segments);

  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      aria-valuetext={`${value} of ${max}`}
      className={cn("flex gap-1", className)}
    >
      {Array.from({ length: segments }, (_, index) => (
        <span
          key={index}
          className={cn(
            "h-1.5 flex-1 rounded-full transition-colors",
            index >= filled && "bg-(--border-default)",
            index < filled &&
              (value > max ? "bg-(--warning-icon)" : "bg-(--color-primary)"),
          )}
        />
      ))}
    </div>
  );
};

export { Meter };
