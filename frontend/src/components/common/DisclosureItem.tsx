import { Badge, type BadgeProps } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import type { ReactNode, ToggleEvent } from "react";

/** Without this, an entry at the end of a full list would open out of sight. */
function showOpened({ currentTarget }: ToggleEvent<HTMLDetailsElement>): void {
  const list = currentTarget.closest("ul, ol");
  if (!currentTarget.open || !list) return;
  const entry = currentTarget.getBoundingClientRect();
  const area = list.getBoundingClientRect();
  const hiddenHeight = entry.bottom - area.bottom;
  if (hiddenHeight <= 0) return;
  list.scrollBy({ top: Math.min(hiddenHeight, entry.top - area.top) });
}

type DisclosureListProps = { isOrdered?: boolean; children: ReactNode };

/**
 * Scrolls by itself, so that a long list does not make the page long. On phones
 * the page scrolls instead: one scroll area in another is hard to use there.
 */
export const DisclosureList = ({
  isOrdered,
  children,
}: DisclosureListProps) => {
  const List = isOrdered ? "ol" : "ul";
  return (
    <List className="divide-y divide-(--border-muted) border-t border-(--border-muted) motion-safe:scroll-smooth @lg/main:max-h-[min(32rem,70dvh)] @lg/main:overflow-y-auto">
      {children}
    </List>
  );
};

type DisclosureItemProps = {
  badge: { label: string; variant: BadgeProps["variant"] };
  title: ReactNode;
  description: ReactNode;
  leading?: ReactNode;
  children: ReactNode;
};

const DisclosureItem = ({
  badge,
  title,
  description,
  leading,
  children,
}: DisclosureItemProps) => (
  <li className="flex items-start">
    {leading && (
      <div className="shrink-0 pt-3.5 pl-[calc(var(--card-padding)-0.5rem)]">
        {leading}
      </div>
    )}
    <details onToggle={showOpened} className="group min-w-0 flex-1">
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
