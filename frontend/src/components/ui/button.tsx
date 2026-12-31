import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle, type LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

const buttonVariants = cva(
  [
    "relative inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap",
    "rounded-lg text-sm font-medium select-none",
    "transition-all duration-200 ease-out",
    "ring-offset-(--bg-app) focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-2 focus-visible:outline-none",
    "disabled:pointer-events-none disabled:opacity-50",
    "active:translate-y-px active:scale-[0.97]",
  ],
  {
    variants: {
      variant: {
        primary:
          "border border-transparent bg-[linear-gradient(175.46deg,#f59e1a_3.49%,#d48108_96.14%)] text-(--color-primary-contrast) hover:shadow-sm hover:brightness-105",
        outline:
          "border border-(--border-default) bg-(--bg-surface) text-(--text-primary) hover:border-(--color-primary-border) hover:text-(--text-link)",
        ghost:
          "bg-transparent text-(--text-link) hover:bg-(--color-primary-subtle)",
        link: "bg-transparent text-(--text-primary) underline underline-offset-4 hover:text-(--text-link)",
        danger:
          "border border-transparent bg-red-600 text-white hover:bg-red-700",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4",
        lg: "h-11 px-6 text-base",
        icon: "size-10",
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
}: ButtonProps) => (
  <button
    type={type}
    disabled={disabled || isLoading}
    aria-busy={isLoading || undefined}
    className={cn(buttonVariants({ variant, size, fullWidth }), className)}
    {...props}
  >
    {isLoading ? (
      <LoaderCircle className="size-4.5 shrink-0 animate-spin" aria-hidden />
    ) : (
      LeftIcon && <LeftIcon className="size-4.5 shrink-0" aria-hidden />
    )}
    {children}
    {RightIcon && !isLoading && (
      <RightIcon className="size-4.5 shrink-0" aria-hidden />
    )}
  </button>
);

export { Button, buttonVariants };
