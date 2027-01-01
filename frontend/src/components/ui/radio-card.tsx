import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

export const optionClass =
  "cursor-pointer rounded-lg border border-(--border-input) bg-(--bg-input) transition-colors hover:border-(--text-muted) has-checked:border-(--color-primary) has-checked:bg-(--color-primary-subtle) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--focus-ring)";

type RadioCardProps = ComponentProps<"input"> & { label: string; text: string };

const RadioCard = ({ label, text, ...props }: RadioCardProps) => (
  <label className={cn(optionClass, "flex items-center gap-3 px-3.5 py-2.5")}>
    <input
      type="radio"
      className="size-4 shrink-0 accent-(--color-primary) outline-none"
      {...props}
    />
    <span>
      <span className="block font-medium">{label}</span>
      <span className="block text-xs text-(--text-secondary-strong)">
        {text}
      </span>
    </span>
  </label>
);

export { RadioCard };
