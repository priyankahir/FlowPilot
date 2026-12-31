import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

const Skeleton = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    aria-hidden
    className={cn("skeleton-shimmer rounded-md", className)}
    {...props}
  />
);

export { Skeleton };
