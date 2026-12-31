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
    <div className="relative flex items-center">
      <input
        type={isPassword && showPassword ? "text" : type}
        className={cn(
          "h-11 w-full rounded-lg border border-(--border-default) bg-(--bg-surface) px-3 py-2",
          // 16px on small screens stops iOS from zooming into focused fields.
          "text-base text-(--text-primary) transition-colors duration-200 placeholder:text-(--text-muted) md:text-sm",
          "focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:ring-offset-1 focus-visible:ring-offset-(--bg-app) focus-visible:outline-none",
          "aria-invalid:border-(--rejected-icon)",
          "disabled:cursor-not-allowed disabled:bg-(--bg-surface-hover) disabled:text-(--text-muted)",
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
          className="absolute right-1.5 cursor-pointer rounded-md p-2 text-(--text-secondary) transition-colors hover:text-(--text-primary) focus-visible:ring-2 focus-visible:ring-(--color-primary) focus-visible:outline-none"
        >
          {showPassword ? (
            <EyeOff className="size-4.5" aria-hidden />
          ) : (
            <Eye className="size-4.5" aria-hidden />
          )}
        </button>
      )}
    </div>
  );
};

export { Input };
