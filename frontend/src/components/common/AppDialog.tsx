"use client";

import { Dialog } from "radix-ui";
import { useState, type ReactNode } from "react";

type AppDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
};

const AppDialog = (props: AppDialogProps) => {
  // A caller may clear its content when it closes the dialog, which is still fading out then.
  const [shown, setShown] = useState(props);
  if (props.isOpen && shown !== props) setShown(props);

  return (
    <Dialog.Root
      open={props.isOpen}
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="animate-fade-in fixed inset-0 z-40 bg-(--bg-overlay)" />
        <Dialog.Content
          aria-describedby={undefined}
          className="animate-dialog-in glass-panel fixed inset-0 z-50 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[min(30rem,calc(100vw-2rem))] overflow-y-auto rounded-xl p-5 focus:outline-none sm:p-6"
        >
          <Dialog.Title className="mb-5 text-lg font-semibold wrap-anywhere">
            {shown.title}
          </Dialog.Title>
          {shown.children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default AppDialog;
