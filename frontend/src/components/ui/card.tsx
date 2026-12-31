import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

const Card = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    className={cn(
      "rounded-xl border border-(--border-default) bg-(--bg-surface) p-4 text-(--text-primary) shadow-sm sm:p-6",
      className,
    )}
    {...props}
  />
);

export { Card };
