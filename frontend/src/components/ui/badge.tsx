import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

const badgeVariants = cva(
  "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        neutral:
          "bg-(--bg-muted) text-(--text-secondary-strong) [--dot:var(--text-muted)]",
        primary:
          "bg-(--color-primary-subtle) text-(--text-link) [--dot:var(--color-primary)]",
        info: "bg-(--info-bg) text-(--info-text) [--dot:var(--info-icon)]",
        success:
          "bg-(--success-bg) text-(--success-text) [--dot:var(--success-icon)]",
        warning:
          "bg-(--warning-bg) text-(--warning-text) [--dot:var(--warning-icon)]",
        danger:
          "bg-(--danger-bg) text-(--danger-text) [--dot:var(--danger-icon)]",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

type BadgeProps = ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    /** For a state that can change, such as "Active". */
    hasDot?: boolean;
  };

const Badge = ({
  className,
  variant,
  hasDot,
  children,
  ...props
}: BadgeProps) => (
  <span className={cn(badgeVariants({ variant }), className)} {...props}>
    {hasDot && (
      <span className="size-1.5 rounded-full bg-(--dot)" aria-hidden />
    )}
    {children}
  </span>
);

export { Badge, type BadgeProps };
