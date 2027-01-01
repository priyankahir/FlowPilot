"use client";

import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/apiError";
import { RefreshCw } from "lucide-react";
import { useStartAudit } from "./admin.service";

const StartAuditButton = ({
  websiteId,
  websiteName,
}: {
  websiteId: string;
  websiteName: string;
}) => {
  const startAudit = useStartAudit(websiteId);
  return (
    <Button
      variant="outline"
      size="sm"
      leftIcon={RefreshCw}
      isLoading={startAudit.isPending}
      aria-label={`Run the audit of ${websiteName} again`}
      onClick={() =>
        startAudit.mutate(undefined, {
          onSuccess: () => showToast("success", "Audit started"),
          onError: (error) => showToast("error", getApiErrorMessage(error)),
        })
      }
    >
      Run again
    </Button>
  );
};

export default StartAuditButton;
