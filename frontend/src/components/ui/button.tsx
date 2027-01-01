import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle, type LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

const buttonVariants = cva(
  [
    "relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border",
    "text-sm font-medium whitespace-nowrap select-none",
    "transition-[color,background-color,border-color,box-shadow,filter]",
    // Pressed: a shade darker and flat on the page.
    "active:shadow-none active:brightness-92",
    "disabled:pointer-events-none disabled:not-aria-busy:opacity-50",
  ],
  {
    variants: {
      variant: {
        primary:
          "border-transparent bg-(--color-primary-solid) text-(--color-primary-contrast) shadow-(--shadow-card) hover:bg-(--color-primary-solid-hover)",
        outline:
          "border-(--border-input) bg-(--bg-surface) text-(--text-primary) shadow-(--shadow-card) hover:border-(--text-muted) hover:bg-(--bg-surface-hover)",
        ghost:
          "border-transparent text-(--text-secondary-strong) hover:bg-(--bg-muted) hover:text-(--text-primary)",
        danger:
          "border-transparent bg-(--danger-solid) text-(--color-primary-contrast) shadow-(--shadow-card) hover:bg-(--danger-solid-hover)",
        // Only opens a question, so it does not shout. The answer uses "danger".
        dangerOutline:
          "border-(--border-input) bg-(--bg-surface) text-(--danger-text) shadow-(--shadow-card) hover:border-(--danger-border) hover:bg-(--danger-bg)",
      },
      size: {
        sm: "h-(--control-height-sm) gap-1.5 px-2.5",
        md: "h-(--control-height) gap-2 px-3.5",
        lg: "h-11 gap-2 px-5 text-md",
        icon: "size-(--control-height)",
      },
      fullWidth: { true: "w-full" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    isLoading?: boolean;
    leftIcon?: LucideIcon;
    rightIcon?: LucideIcon;
  };

const Button = ({
  className,
  variant,
  size,
  fullWidth,
  isLoading = false,
  disabled,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  type = "button",
  children,
  ...props
}: ButtonProps) => {
  const spinner = (
    <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
  );
  // The spinner takes the place of the icon or covers the label, so the width stays the same.
  const isCovered = isLoading && !LeftIcon;

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(buttonVariants({ variant, size, fullWidth }), className)}
      {...props}
    >
      {isCovered && <span className="absolute">{spinner}</span>}
      {LeftIcon &&
        (isLoading ? (
          spinner
        ) : (
          <LeftIcon className="size-4 shrink-0" aria-hidden />
        ))}
      {isCovered ? (
        <span className="inline-flex items-center gap-[inherit] opacity-0">
          {children}
        </span>
      ) : (
        children
      )}
      {RightIcon && (
        <RightIcon
          className={cn("size-4 shrink-0", isCovered && "opacity-0")}
          aria-hidden
        />
      )}
    </button>
  );
};

export { Button, buttonVariants, type ButtonProps };
