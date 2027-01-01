import { cn } from "@/lib/utils";
import { ChevronsUpDown, Globe } from "lucide-react";

const FIELD_CLASS =
  "flex h-9 items-center gap-2 rounded-lg border bg-(--bg-input) px-3";

/** A form with an address and how often it is audited. */
export const AddressPicture = () => (
  <div className="w-full max-w-64 space-y-2.5">
    <div
      className={cn(
        FIELD_CLASS,
        "border-(--color-primary) ring-3 ring-(--focus-halo)",
      )}
    >
      <Globe className="size-4 text-(--text-secondary)" />
      example.com
    </div>
    <div className="flex gap-2.5">
      <div
        className={cn(
          FIELD_CLASS,
          "flex-1 justify-between border-(--border-input)",
        )}
      >
        6 hours
        <ChevronsUpDown className="size-4 text-(--text-secondary)" />
      </div>
      <div className="flex h-9 items-center rounded-lg bg-(--color-primary-solid) px-4 font-medium text-(--color-primary-contrast)">
        Add
      </div>
    </div>
  </div>
);

const LANES = [
  { interval: "Every hour", audits: 12 },
  { interval: "Every 6 hours", audits: 6 },
  { interval: "Every 24 hours", audits: 3 },
];

/** One line for each website. The full dots are in the past. */
export const SchedulePicture = () => (
  <div className="w-full max-w-72 space-y-5">
    {LANES.map(({ interval, audits }) => (
      <div key={interval} className="flex items-center gap-4">
        <span className="w-24 shrink-0 text-xs text-(--text-secondary)">
          {interval}
        </span>
        <span className="flex flex-1 items-center justify-between">
          {Array.from({ length: audits }, (_, index) => (
            <span
              key={index}
              className={cn(
                "size-2 rounded-full border",
                index < audits / 2
                  ? "border-(--color-primary) bg-(--color-primary)"
                  : "border-(--border-input)",
              )}
            />
          ))}
        </span>
      </div>
    ))}
  </div>
);

const PRIORITIES = [
  { dot: "bg-(--danger-icon)", width: "w-full" },
  { dot: "bg-(--warning-icon)", width: "w-3/4" },
  { dot: "bg-(--color-accent)", width: "w-1/2" },
];

/** A list in which the most important line is the first and the longest. */
export const PriorityPicture = () => (
  <div className="w-full max-w-64 space-y-2">
    {PRIORITIES.map(({ dot, width }, index) => (
      <div
        key={dot}
        className="flex h-10 items-center gap-3 rounded-lg border border-(--border-default) bg-(--bg-surface) px-3"
      >
        <span className="text-xs font-semibold text-(--text-secondary)">
          {index + 1}
        </span>
        <span className="flex-1">
          <span
            className={cn(
              "block h-2 rounded-full bg-(--border-default)",
              width,
            )}
          />
        </span>
        <span className={cn("size-2 rounded-full", dot)} />
      </div>
    ))}
  </div>
);
