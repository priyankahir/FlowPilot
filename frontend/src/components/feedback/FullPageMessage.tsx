import { Card } from "@/components/ui/card";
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
  <main className="app-background flex min-h-dvh items-center justify-center p-4">
    <Card className="flex w-full max-w-lg flex-col items-start gap-6 shadow-lg">
      <span className="flex size-14 items-center justify-center rounded-xl bg-(--color-primary-subtle) text-(--text-link)">
        <Icon className="size-7" aria-hidden />
      </span>
      <div className="space-y-2">
        <h1 className="text-xl font-semibold sm:text-2xl">{title}</h1>
        <p className="text-sm text-(--text-secondary) sm:text-base">
          {description}
        </p>
      </div>
      {action}
    </Card>
  </main>
);

export default FullPageMessage;
