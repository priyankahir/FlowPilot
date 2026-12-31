import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

const badgeVariants = cva(
  "inline-flex shrink-0 items-center rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        neutral: "bg-(--bg-surface-hover) text-(--text-secondary)",
        primary: "bg-(--color-primary-subtle) text-(--text-link)",
        success: "bg-(--success-bg) text-(--success-text)",
        warning: "bg-(--amber-chip-bg) text-(--amber-chip-text)",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

type BadgeProps = ComponentProps<"span"> & VariantProps<typeof badgeVariants>;

const Badge = ({ className, variant, ...props }: BadgeProps) => (
  <span className={cn(badgeVariants({ variant }), className)} {...props} />
);

export { Badge, type BadgeProps };
