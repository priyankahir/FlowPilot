import { cn } from "@/lib/utils";
import Link from "next/link";
import type { ComponentProps } from "react";

const TextLink = ({ className, ...props }: ComponentProps<typeof Link>) => (
  <Link
    className={cn(
      "rounded-sm font-medium text-(--text-link) underline-offset-4 hover:text-(--text-link-hover) hover:underline",
      "focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:outline-none",
      className,
    )}
    {...props}
  />
);

export default TextLink;
