"use client";

import { cn } from "@/lib/utils";

type FilterTabsProps<TValue> = {
  /** Such as "Status". */
  label: string;
  options: readonly { value: TValue; label: string }[];
  value: TValue;
  onChange: (value: TValue) => void;
};

/** A filter with few choices, all of which can be seen. */
const FilterTabs = <TValue extends string>({
  label,
  options,
  value,
  onChange,
}: FilterTabsProps<TValue>) => (
  <div
    role="group"
    aria-label={label}
    className="flex gap-1 overflow-x-auto p-(--card-padding)"
  >
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
        className={cn(
          "h-(--control-height-sm) shrink-0 cursor-pointer rounded-lg px-3 font-medium transition-colors",
          option.value === value
            ? "bg-(--color-primary-subtle) text-(--text-link)"
            : "text-(--text-secondary-strong) hover:bg-(--bg-muted) hover:text-(--text-primary)",
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
);

export default FilterTabs;
