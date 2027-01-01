import { cn } from "@/lib/utils";
import type { ComponentProps, ReactNode } from "react";

/** Add `p-0` when something inside, such as a table, has to reach the edges. */
const Card = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    className={cn(
      "rounded-xl border border-(--border-default) bg-(--bg-surface) p-(--card-padding) text-(--text-primary) shadow-(--shadow-card)",
      className,
    )}
    {...props}
  />
);

type CardHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  /** A text link or a small button. */
  action?: ReactNode;
  className?: string;
};

/** The title is as high as a small button, so titles line up from card to card. */
const CardHeader = ({
  title,
  description,
  action,
  className,
}: CardHeaderProps) => (
  <div className={cn("flex items-start justify-between gap-4", className)}>
    <div className="min-w-0">
      <h2 className="flex min-h-(--control-height-sm) items-center text-md font-semibold">
        {title}
      </h2>
      {description && <p className="text-(--text-secondary)">{description}</p>}
    </div>
    {action && (
      <div className="flex min-h-(--control-height-sm) shrink-0 items-center">
        {action}
      </div>
    )}
  </div>
);

/** Two parts with a line between them, side by side where the card is wide enough. */
const CardSplit = (props: ComponentProps<"div">) => (
  <div className="@container">
    <div
      className="grid gap-4 *:last:border-t *:last:border-(--border-muted) *:last:pt-4 @xl:grid-cols-2 @xl:gap-8 @xl:*:last:border-t-0 @xl:*:last:border-l @xl:*:last:pt-0 @xl:*:last:pl-8"
      {...props}
    />
  </div>
);

/** The last line of a card with `p-0`, below its table. */
const CardFooter = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    className={cn(
      "border-t border-(--border-muted) px-(--card-padding) py-3",
      className,
    )}
    {...props}
  />
);

export { Card, CardFooter, CardHeader, CardSplit };
