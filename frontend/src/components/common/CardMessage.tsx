import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type CardMessageProps = {
  icon: LucideIcon;
  tone?: "neutral" | "success";
  title: string;
  /** "h1" when it is the only thing on the page. */
  titleAs?: "h1" | "h2" | "h3";
  /** One or two sentences. */
  children: ReactNode;
  action?: ReactNode;
};

/** Fills a card that has nothing to list: what this means and what to do next. */
const CardMessage = ({
  icon: Icon,
  tone = "neutral",
  title,
  titleAs: Title = "h2",
  children,
  action,
}: CardMessageProps) => (
  <div className="flex h-full flex-col items-center justify-center py-6 text-center">
    <span
      className={cn(
        "flex size-10 items-center justify-center rounded-lg",
        tone === "neutral" && "bg-(--bg-muted) text-(--text-secondary-strong)",
        tone === "success" && "bg-(--success-bg) text-(--success-icon)",
      )}
    >
      <Icon className="size-5" aria-hidden />
    </span>
    <Title className="mt-4 text-md font-semibold">{title}</Title>
    <p className="mt-1 max-w-md text-(--text-secondary)">{children}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export default CardMessage;
