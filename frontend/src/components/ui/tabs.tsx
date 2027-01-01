"use client";

import { cn } from "@/lib/utils";
import { Tabs as RadixTabs } from "radix-ui";
import type { ComponentProps } from "react";

const Tabs = RadixTabs.Root;

/** Scrolls sideways by itself where there is little room. */
const TabsList = ({
  className,
  ...props
}: ComponentProps<typeof RadixTabs.List>) => (
  <RadixTabs.List
    className={cn(
      "flex gap-1 overflow-x-auto px-[calc(var(--card-padding)-0.625rem)] pt-2",
      className,
    )}
    {...props}
  />
);

const TabsTrigger = ({
  className,
  ...props
}: ComponentProps<typeof RadixTabs.Trigger>) => (
  <RadixTabs.Trigger
    className={cn(
      "relative flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-md px-2.5 font-medium text-(--text-secondary-strong) -outline-offset-2 transition-colors hover:text-(--text-primary)",
      "after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:rounded-full data-[state=active]:text-(--text-primary) data-[state=active]:after:bg-(--color-primary)",
      className,
    )}
    {...props}
  />
);

const TabsContent = (props: ComponentProps<typeof RadixTabs.Content>) => (
  <RadixTabs.Content {...props} />
);

export { Tabs, TabsContent, TabsList, TabsTrigger };
