import { cn } from "@/lib/utils";
import Link from "next/link";
import type { ComponentProps } from "react";

const TextLink = ({ className, ...props }: ComponentProps<typeof Link>) => (
  <Link
    className={cn(
      "rounded-sm font-medium text-(--text-link) underline-offset-4 transition-colors hover:text-(--text-link-hover) hover:underline",
      className,
    )}
    {...props}
  />
);

export default TextLink;
