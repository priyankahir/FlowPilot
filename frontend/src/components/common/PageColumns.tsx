import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

/**
 * Work on the left and facts on the right, or one column where there is little room.
 * Facts that have to be read first come first here, with `@4xl/main:order-last`.
 */
const PageColumns = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    className={cn(
      "grid gap-6 @4xl/main:grid-cols-[minmax(0,1fr)_20rem] @7xl/main:grid-cols-[minmax(0,1fr)_24rem]",
      className,
    )}
    {...props}
  />
);

export default PageColumns;
