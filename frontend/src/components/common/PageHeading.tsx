import type { ReactNode } from "react";

type PageHeadingProps = {
  title: string;
  description: ReactNode;
  action?: ReactNode;
};

const PageHeading = ({ title, description, action }: PageHeadingProps) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0 space-y-1">
      <h1 className="text-2xl font-semibold tracking-tight wrap-break-word">
        {title}
      </h1>
      <div className="text-sm text-(--text-secondary) sm:text-base">
        {description}
      </div>
    </div>
    {action}
  </div>
);

export default PageHeading;
