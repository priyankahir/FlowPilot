import { cn } from "@/lib/utils";
import { Check, Minus } from "lucide-react";
import type { PlanFeature } from "./planFeatures";

type PlanFeatureItemProps = PlanFeature & { className?: string };

/** One line of a plan. A missing feature is also named as missing for screen readers. */
const PlanFeatureItem = ({
  label,
  isIncluded,
  className,
}: PlanFeatureItemProps) => {
  const Icon = isIncluded ? Check : Minus;
  return (
    <li
      className={cn(
        "flex items-start gap-2",
        !isIncluded && "text-(--text-secondary)",
        className,
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          isIncluded ? "text-(--success-icon)" : "text-(--text-muted)",
        )}
        aria-hidden
      />
      <span>
        {!isIncluded && <span className="sr-only">No </span>}
        {label}
      </span>
    </li>
  );
};

export default PlanFeatureItem;
