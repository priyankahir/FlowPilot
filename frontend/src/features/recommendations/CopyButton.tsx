"use client";

import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { Copy } from "lucide-react";

type CopyButtonProps = {
  text: string;
  /** Names what is copied, if the button alone does not say it. */
  label?: string;
  variant?: "ghost" | "outline";
  children?: string;
};

const CopyButton = ({
  text,
  label,
  variant = "ghost",
  children = "Copy",
}: CopyButtonProps) => {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      showToast("success", "Copied");
    } catch {
      showToast("error", "Your browser did not allow copying.");
    }
  };

  return (
    <Button
      variant={variant}
      size="sm"
      leftIcon={Copy}
      aria-label={label}
      onClick={() => void copy()}
    >
      {children}
    </Button>
  );
};

export default CopyButton;
