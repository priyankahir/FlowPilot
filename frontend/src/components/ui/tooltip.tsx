"use client";

import { Tooltip as RadixTooltip } from "radix-ui";
import type { ComponentProps, ReactElement, ReactNode } from "react";

/** Belongs around the app: a second tooltip opens at once while the pointer moves from one to the next. */
const TooltipProvider = ({ children }: { children: ReactNode }) => (
  <RadixTooltip.Provider delayDuration={300}>{children}</RadixTooltip.Provider>
);

type TooltipProps = {
  /** A few words. Never the only place where something is explained. */
  label: string;
  side?: ComponentProps<typeof RadixTooltip.Content>["side"];
  /** For a control whose text is visible at the moment. */
  isDisabled?: boolean;
  /** One element that can have focus, such as a button or a link. */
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
