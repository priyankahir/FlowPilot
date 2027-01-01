import { cn } from "@/lib/utils";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { toast } from "sonner";

const VARIANTS = {
  success: {
    icon: CircleCheck,
    iconColor: "text-(--success-icon)",
    role: "status",
    duration: 4000,
  },
  info: {
    icon: Info,
    iconColor: "text-(--info-icon)",
    role: "status",
    duration: 6000,
  },
  error: {
    icon: CircleAlert,
    iconColor: "text-(--danger-icon)",
    role: "alert",
    duration: 6000,
  },
};

export function showToast(variant: keyof typeof VARIANTS, message: string) {
  const { icon: Icon, iconColor, role, duration } = VARIANTS[variant];

  return toast.custom(
    (id) => (
      <div role={role} className="flex items-center gap-2.5 py-2 pr-2 pl-3.5">
        <Icon className={cn("size-4 shrink-0", iconColor)} aria-hidden />
        <p className="min-w-0 flex-1 py-1 font-medium wrap-anywhere">
          {message}
        </p>
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={() => toast.dismiss(id)}
          className="flex size-(--control-height-sm) shrink-0 cursor-pointer items-center justify-center rounded-md text-(--text-secondary) transition-colors hover:bg-(--bg-float-hover) hover:text-(--text-primary)"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
    ),
    {
      id: message,
      duration,
      className:
        "glass-panel mx-auto w-full max-w-[min(22rem,calc(100vw-2rem))] rounded-xl",
    },
  );
}
