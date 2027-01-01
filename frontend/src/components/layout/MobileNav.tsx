"use client";

import Logo from "@/components/common/Logo";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState, type MouseEvent, type ReactNode } from "react";
import SidebarNav from "./SidebarNav";

/** The sidebar as a drawer. The dialog keeps focus inside and closes on Escape. */
const MobileNav = ({ plan }: { plan: ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false);

  const closeAfterLink = ({ target }: MouseEvent) => {
    if (target instanceof Element && target.closest("a")) setIsOpen(false);
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open menu"
          className="-ml-3"
        >
          <Menu className="size-5" aria-hidden />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="animate-fade-in fixed inset-0 z-40 bg-(--bg-overlay)" />
        <Dialog.Content
          aria-describedby={undefined}
          onClick={closeAfterLink}
          className="animate-drawer-in fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-(--border-default) bg-(--bg-sidebar) text-(--text-primary) shadow-(--shadow-float) focus:outline-none"
        >
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <div className="flex h-(--header-height) shrink-0 items-center justify-between border-b border-(--border-default) pr-2 pl-5">
            <Logo />
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Close menu">
                <X className="size-5" aria-hidden />
              </Button>
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <SidebarNav />
          </div>
          {plan && (
            <div className="border-t border-(--border-default) p-3">{plan}</div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default MobileNav;
