"use client";

import { cn } from "@/lib/utils";
import { DropdownMenu } from "radix-ui";
import type { ComponentProps, ReactElement, ReactNode } from "react";

type MenuProps = {
  /** One button. */
  trigger: ReactElement;
  className?: string;
  children: ReactNode;
};

const Menu = ({ trigger, className, children }: MenuProps) => (
  // A modal menu would take the scrollbar of the page away while it is open.
  <DropdownMenu.Root modal={false}>
    <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        align="end"
        sideOffset={6}
        collisionPadding={8}
        className={cn(
          "animate-float-in glass-panel z-50 w-60 rounded-xl p-1.5",
          className,
        )}
      >
        {children}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>
);

const MenuLabel = ({
  className,
  ...props
}: ComponentProps<typeof DropdownMenu.Label>) => (
  <DropdownMenu.Label className={cn("px-2.5 py-2", className)} {...props} />
);

/** Starts with an icon. With `asChild`, a link can be the item. */
const MenuItem = ({
  className,
  isDanger,
  ...props
}: ComponentProps<typeof DropdownMenu.Item> & { isDanger?: boolean }) => (
  <DropdownMenu.Item
    className={cn(
      "flex h-(--control-height) cursor-pointer items-center gap-2.5 rounded-md px-2.5 transition-colors outline-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-(--bg-float-hover) [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-(--text-secondary)",
      isDanger && "text-(--danger-text) [&_svg]:text-(--danger-icon)",
      className,
    )}
    {...props}
  />
);

const MenuSeparator = () => (
  <DropdownMenu.Separator className="-mx-1.5 my-1.5 h-px bg-(--border-float)" />
);

export { Menu, MenuItem, MenuLabel, MenuSeparator };
