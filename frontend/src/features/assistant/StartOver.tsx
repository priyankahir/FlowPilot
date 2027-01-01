"use client";

import ConfirmDialog from "@/components/common/ConfirmDialog";
import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { getApiErrorMessage } from "@/lib/apiError";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { useClearConversation } from "./assistant.service";

type StartOverProps = {
  auditId: string;
  isDisabled: boolean;
  onCleared: () => void;
};

const StartOver = ({ auditId, isDisabled, onCleared }: StartOverProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const clear = useClearConversation(auditId);
  return (
    <>
      <Tooltip label="Start over">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Start over"
          disabled={isDisabled}
          onClick={() => setIsOpen(true)}
        >
          <RotateCcw className="size-4" aria-hidden />
        </Button>
      </Tooltip>
      <ConfirmDialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        isBusy={clear.isPending}
        title="Start over?"
        confirmLabel="Delete and start over"
        onConfirm={() =>
          clear.mutate(undefined, {
            onSuccess: onCleared,
            onError: (error) => showToast("error", getApiErrorMessage(error)),
            onSettled: () => setIsOpen(false),
          })
        }
      >
        This deletes your questions about this report and the answers to them.
      </ConfirmDialog>
    </>
  );
};

export default StartOver;
