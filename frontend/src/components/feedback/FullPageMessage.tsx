import PublicFrame from "@/components/layout/PublicFrame";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type FullPageMessageProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action: ReactNode;
};

/** Shared layout of the 404 and error pages. */
const FullPageMessage = ({
  icon: Icon,
  title,
  description,
  action,
}: FullPageMessageProps) => (
  <PublicFrame>
    <div className="mx-auto flex max-w-md flex-col items-center pt-[12dvh] text-center">
      <span className="flex size-10 items-center justify-center rounded-lg bg-(--bg-muted) text-(--text-secondary-strong)">
        <Icon className="size-5" aria-hidden />
      </span>
      <h1 className="mt-5 text-2xl font-semibold sm:text-3xl">{title}</h1>
      <p className="mt-2 mb-6 text-md text-(--text-secondary-strong)">
        {description}
      </p>
      {action}
    </div>
  </PublicFrame>
);

export default FullPageMessage;
