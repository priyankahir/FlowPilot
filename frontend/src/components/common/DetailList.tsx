import type { ReactNode } from "react";

/** Facts as label and value, one for each line. */
export const DetailList = ({ children }: { children: ReactNode }) => (
  <dl className="divide-y divide-(--border-muted)">{children}</dl>
);

export const Detail = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
    <dt className="shrink-0 text-(--text-secondary)">{label}</dt>
    <dd className="min-w-0 text-right font-medium wrap-anywhere">{children}</dd>
  </div>
);
