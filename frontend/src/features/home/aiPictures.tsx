import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Sparkles } from "lucide-react";

const PANEL_CLASS =
  "w-full max-w-sm rounded-xl border border-(--border-default) bg-(--bg-surface) p-4 shadow-(--shadow-raised)";

const VERSIONS = [
  { label: "Now", title: "Home", isNew: false },
  {
    label: "New",
    title: "Fresh Bread in Pune Every Morning | Sunrise Bakery",
    isNew: true,
  },
];

export const PlanPicture = () => (
  <div className={cn(PANEL_CLASS, "space-y-3")}>
    <div className="flex items-center justify-between gap-3">
      <p className="font-medium">Write a title for the home page</p>
      <Badge variant="success">+5 points</Badge>
    </div>
    {VERSIONS.map(({ label, title, isNew }) => (
      <div
        key={label}
        className={cn(
          "rounded-lg border px-3 py-2",
          isNew
            ? "border-(--success-border) bg-(--success-bg)"
            : "border-(--border-default) bg-(--bg-muted)",
        )}
      >
        <p
          className={cn(
            "text-xs font-semibold",
            isNew ? "text-(--success-text)" : "text-(--text-secondary-strong)",
          )}
        >
          {label}
        </p>
        <p className="mt-0.5 font-medium text-(--text-link)">{title}</p>
      </div>
    ))}
  </div>
);

export const AnswerPicture = () => (
  <div className={cn(PANEL_CLASS, "space-y-3")}>
    <p className="flex items-center gap-2 font-medium">
      <Sparkles className="size-4 text-(--color-accent)" />
      Ask AI
    </p>
    <p className="ml-auto w-fit rounded-xl rounded-br-sm bg-(--color-primary-subtle) px-3.5 py-2">
      What should I fix first?
    </p>
    <p>
      The missing title of the <strong className="font-semibold">about</strong>{" "}
      page. Search results show an invented one until then.
    </p>
    <p className="flex items-center gap-2 text-xs text-(--text-secondary)">
      About <Badge>Page title</Badge>
    </p>
  </div>
);
