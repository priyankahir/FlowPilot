import type { ReactNode } from "react";

type PageHeadingProps = {
  title: string;
  description: ReactNode;
  action?: ReactNode;
};

/** On phones the action stands next to the title, above the full width of the text. */
const PageHeading = ({ title, description, action }: PageHeadingProps) => (
  <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 sm:gap-y-1">
    <h1 className="flex min-h-9 items-center text-2xl font-semibold wrap-anywhere sm:min-h-0">
      {title}
    </h1>
    <div className="col-span-2 row-start-2 text-(--text-secondary-strong) sm:col-span-1">
      {description}
    </div>
    {action && (
      // Taller than the title on touch screens, but it must not push the text down
      // when it appears after the data.
      <div className="-my-1 sm:row-span-2 sm:my-0">{action}</div>
    )}
  </div>
);

export default PageHeading;
