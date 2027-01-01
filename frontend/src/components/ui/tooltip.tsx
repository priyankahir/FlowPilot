"use client";

import { Tooltip as RadixTooltip } from "radix-ui";
import type { ComponentProps, ReactElement, ReactNode } from "react";

const TooltipProvider = ({ children }: { children: ReactNode }) => (
  <RadixTooltip.Provider delayDuration={300}>{children}</RadixTooltip.Provider>
);

type TooltipProps = {
  label: string;
  side?: ComponentProps<typeof RadixTooltip.Content>["side"];
  isDisabled?: boolean;
  children: ReactElement;
};

const Tooltip = ({ label, side, isDisabled, children }: TooltipProps) => (
  <RadixTooltip.Root>
    <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
    {!isDisabled && (
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side={side}
          sideOffset={8}
          collisionPadding={8}
          className="animate-float-in dark glass-panel z-50 max-w-64 rounded-md px-2.5 py-1.5 text-xs font-medium shadow-(--shadow-raised)!"
        >
          {label}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    )}
  </RadixTooltip.Root>
);

export { Tooltip, TooltipProvider };
