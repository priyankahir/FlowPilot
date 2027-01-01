import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import { CircleAlert, Info, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

const noticeVariants = cva(
  "flex items-start gap-2.5 rounded-lg border px-3 py-2.5",
  {
    variants: {
      variant: {
        info: "border-(--info-border) bg-(--info-bg) text-(--info-text)",
        danger:
          "border-(--danger-border) bg-(--danger-bg) text-(--danger-text)",
      },
    },
    defaultVariants: { variant: "info" },
  },
);

type NoticeProps = VariantProps<typeof noticeVariants> & {
  icon?: LucideIcon;
  /** "alert" for something that went wrong just now. */
  role?: "alert";
  className?: string;
  children: ReactNode;
};

/** One or two sentences that must not be missed. */
const Notice = ({ variant, icon, role, className, children }: NoticeProps) => {
  const Icon = icon ?? (variant === "danger" ? CircleAlert : Info);
  return (
    <div className={cn(noticeVariants({ variant }), className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p role={role} className="min-w-0 wrap-anywhere">
        {children}
      </p>
    </div>
  );
};

export { Notice };
