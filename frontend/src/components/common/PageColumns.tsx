import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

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
