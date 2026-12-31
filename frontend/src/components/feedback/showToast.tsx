import { cn } from "@/lib/utils";
import { Check, Info, TriangleAlert, X, type LucideIcon } from "lucide-react";
import { toast } from "sonner";

type ToastVariant = "success" | "error" | "warning" | "info";

const VARIANTS: Record<
  ToastVariant,
  { icon: LucideIcon; container: string; badge: string; text: string }
> = {
  success: {
    icon: Check,
    container: "border-(--success-border) bg-(--success-bg)",
    badge: "bg-(--success-icon-bg) text-(--success-icon) toast-icon-success",
    text: "text-(--success-text)",
  },
  error: {
    icon: X,
    container: "border-(--rejected-border) bg-(--rejected-bg)",
    badge: "bg-(--rejected-icon-bg) text-(--rejected-icon) toast-icon-error",
    text: "text-(--rejected-text)",
  },
  warning: {
    icon: TriangleAlert,
    container: "border-(--amber-border) bg-(--amber-bg)",
    badge: "bg-(--amber-icon-bg) text-(--amber-icon) toast-icon-warning",
    text: "text-(--amber-chip-text)",
  },
  info: {
    icon: Info,
    container: "border-(--info-border) bg-(--info-bg)",
    badge: "bg-(--info-icon-bg) text-(--info-icon) toast-icon-info",
    text: "text-(--info-text)",
  },
};

export function showToast(variant: ToastVariant, message: string) {
  const { icon: Icon, container, badge, text } = VARIANTS[variant];

  return toast.custom(
    (id) => (
      <div
        role={variant === "error" ? "alert" : "status"}
        className={cn(
          "animate-toast-card-in flex w-[min(24rem,calc(100vw-2rem))] items-center gap-3 rounded-xl border px-3.5 py-3 shadow-lg",
          container,
        )}
      >
        <span
          className={cn(
            "inline-flex size-8 shrink-0 items-center justify-center rounded-full",
            badge,
          )}
        >
          <Icon className="size-4" strokeWidth={2.75} aria-hidden />
        </span>
        <p className={cn("min-w-0 flex-1 text-sm font-medium", text)}>
          {message}
        </p>
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={() => toast.dismiss(id)}
          className={cn(
            "cursor-pointer rounded-md p-1 hover:bg-black/5 dark:hover:bg-white/10",
            text,
          )}
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
    ),
    { duration: variant === "error" ? 6000 : 4000 },
  );
}
