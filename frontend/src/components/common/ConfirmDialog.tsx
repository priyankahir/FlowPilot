"use client";

import { Button } from "@/components/ui/button";
import { AlertDialog } from "radix-ui";
import type { ReactNode } from "react";

type ConfirmDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isBusy: boolean;
  title: string;
  confirmLabel: string;
  children: ReactNode;
};

/** Asks before something that cannot be undone. Stays open until the caller closes it. */
const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  isBusy,
  title,
  confirmLabel,
  children,
}: ConfirmDialogProps) => (
  <AlertDialog.Root
    open={isOpen}
    onOpenChange={(open) => {
      if (!open && !isBusy) onClose();
    }}
  >
    <AlertDialog.Portal>
      <AlertDialog.Overlay className="fixed inset-0 z-40 bg-(--bg-overlay)" />
      <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[min(28rem,calc(100vw-2rem))] -translate-1/2 rounded-xl border border-(--border-default) bg-(--bg-surface) p-6 text-(--text-primary) shadow-lg focus:outline-none">
        <AlertDialog.Title className="text-lg font-semibold">
          {title}
        </AlertDialog.Title>
        <AlertDialog.Description className="mt-2 text-sm text-(--text-secondary)">
          {children}
        </AlertDialog.Description>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <AlertDialog.Cancel asChild>
            <Button variant="outline" disabled={isBusy}>
              Cancel
            </Button>
          </AlertDialog.Cancel>
          <Button variant="danger" isLoading={isBusy} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Portal>
  </AlertDialog.Root>
);

export default ConfirmDialog;
