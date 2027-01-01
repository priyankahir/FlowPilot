import { Badge, type BadgeProps } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

type DisclosureItemProps = {
  badge: { label: string; variant: BadgeProps["variant"] };
  title: ReactNode;
  description: ReactNode;
  /** A control beside the line, such as a checkbox. */
  leading?: ReactNode;
  /** Open at first. After that it is up to the reader. */
  isOpen?: boolean;
  children: ReactNode;
};

/** A line of a list in a card with `p-0`, which opens to show its details. */
const DisclosureItem = ({
  badge,
  title,
  description,
  leading,
  isOpen,
  children,
}: DisclosureItemProps) => (
  <li className="flex items-start">
    {leading && (
      <div className="shrink-0 pt-3.5 pl-[calc(var(--card-padding)-0.5rem)]">
        {leading}
      </div>
    )}
    <details open={isOpen} className="group min-w-0 flex-1">
      <summary
        className={cn(
          "flex cursor-pointer items-center gap-3 px-(--card-padding) py-3.5 transition-colors hover:bg-(--bg-surface-hover) focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden",
          leading && "pl-2",
        )}
      >
        <span className="w-18 shrink-0">
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{title}</span>
          <span className="block text-xs text-(--text-secondary)">
            {description}
          </span>
        </span>
        <ChevronDown
          className="size-4 shrink-0 text-(--text-secondary) transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div
        className={cn(
          "grid gap-4 px-(--card-padding) pb-5",
          leading ? "pl-2" : "@2xl/main:pl-[calc(var(--card-padding)+5.25rem)]",
        )}
      >
        {children}
      </div>
    </details>
  </li>
);

/** What the reader should do, set apart from the reasons. */
export const DisclosureAdvice = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <div className="min-w-0 rounded-lg border border-(--color-primary-border) bg-(--color-primary-subtle) px-3.5 py-3">
    <h4 className="text-xs font-semibold text-(--text-link)">{title}</h4>
    <div className="mt-1">{children}</div>
  </div>
);

export const DisclosureSection = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <div className="min-w-0">
    <h4 className="mb-1.5 text-xs font-semibold text-(--text-secondary)">
      {title}
    </h4>
    {children}
  </div>
);

export const PageLink = ({ url }: { url: string }) => (
  <a
    href={url}
    target="_blank"
    rel="noopener noreferrer"
    className="rounded-sm text-xs break-all text-(--text-link) underline-offset-4 hover:underline"
  >
    {url}
    <span className="sr-only"> (opens in a new tab)</span>
  </a>
);

export default DisclosureItem;
