"use client";

import { cn } from "@/lib/utils";
import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";

const Input = ({
  className,
  type = "text",
  ...props
}: ComponentProps<"input">) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="relative">
      <input
        type={isPassword && showPassword ? "text" : type}
        className={cn(
          "h-(--control-height) w-full rounded-lg border border-(--border-input) bg-(--bg-input) px-3",
          // 16px on small screens stops iOS from zooming into focused fields.
          "text-base text-(--text-primary) placeholder:text-(--text-secondary) lg:text-sm",
          "transition-[border-color,box-shadow] hover:border-(--text-muted)",
          "focus-visible:border-(--color-primary) focus-visible:ring-3 focus-visible:ring-(--focus-halo) focus-visible:outline-none",
          "aria-invalid:border-(--danger-icon) aria-invalid:focus-visible:ring-(--danger-halo)",
          "disabled:cursor-not-allowed disabled:border-(--border-default) disabled:bg-(--bg-muted) disabled:text-(--text-muted)",
          // Edge adds its own reveal button, which would sit next to ours.
          isPassword && "pr-11 [&::-ms-reveal]:hidden",
          className,
        )}
        {...props}
      />
      {isPassword && (
        <button
          type="button"
          aria-label={showPassword ? "Hide password" : "Show password"}
          onClick={() => setShowPassword((visible) => !visible)}
          className="absolute inset-y-1 right-1 flex aspect-square cursor-pointer items-center justify-center rounded-md text-(--text-secondary) transition-colors hover:bg-(--bg-muted) hover:text-(--text-primary)"
        >
          {showPassword ? (
            <EyeOff className="size-4" aria-hidden />
          ) : (
            <Eye className="size-4" aria-hidden />
          )}
        </button>
      )}
    </div>
  );
};

export { Input };
