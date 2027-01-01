"use client";

import { Button } from "@/components/ui/button";
import { AlertDialog } from "radix-ui";
import { useRef, useState, type ReactNode } from "react";

type ConfirmDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isBusy: boolean;
  title: string;
  confirmLabel: string;
  /** For a question about something harmless. */
  isHarmless?: boolean;
  children: ReactNode;
};

/** Asks before something with consequences. Stays open until the caller closes it. */
const ConfirmDialog = (props: ConfirmDialogProps) => {
  // A caller may clear its texts when it closes the dialog, which is still fading out then.
  const [shown, setShown] = useState(props);
  if (props.isOpen && shown !== props) setShown(props);
  const { onClose, onConfirm, isBusy, title, confirmLabel, isHarmless } = shown;

  // Radix gives the focus back only to a trigger of its own.
  const opener = useRef<Element>(null);

  return (
    <AlertDialog.Root
      open={props.isOpen}
      onOpenChange={(open) => {
        if (!open && !isBusy) onClose();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="animate-fade-in fixed inset-0 z-40 bg-(--bg-overlay)" />
        <AlertDialog.Content
          onOpenAutoFocus={() => {
            opener.current = document.activeElement;
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (opener.current instanceof HTMLElement) opener.current.focus();
          }}
          className="animate-dialog-in glass-panel fixed inset-0 z-50 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-xl p-5 focus:outline-none sm:p-6"
        >
          <AlertDialog.Title className="text-lg font-semibold wrap-anywhere">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-(--text-secondary-strong)">
            {shown.children}
          </AlertDialog.Description>
          {/* On phones the action is above the safe choice, which still has the first focus. */}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialog.Cancel asChild>
              <Button variant="outline" disabled={isBusy}>
                Cancel
              </Button>
            </AlertDialog.Cancel>
            <Button
              variant={isHarmless ? "primary" : "danger"}
              isLoading={isBusy}
              onClick={onConfirm}
            >
              {confirmLabel}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
};

export default ConfirmDialog;
