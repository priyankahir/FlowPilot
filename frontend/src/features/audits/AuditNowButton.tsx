"use client";

import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/apiError";
import { ScanSearch } from "lucide-react";
import { isRunning, useAudits, useRequestAudit } from "./audits.service";

const AuditNowButton = ({ websiteId }: { websiteId: string }) => {
  const { data } = useAudits(websiteId, 1);
  const requestAudit = useRequestAudit(websiteId);
  const isBusy = data?.results.some(isRunning) ?? false;

  return (
    <Button
      leftIcon={ScanSearch}
      isLoading={requestAudit.isPending || isBusy}
      onClick={() =>
        requestAudit.mutate(undefined, {
          onSuccess: () => showToast("success", "Audit started"),
          onError: (error) => showToast("error", getApiErrorMessage(error)),
        })
      }
    >
      {isBusy ? "Auditing" : "Audit now"}
    </Button>
  );
};

export default AuditNowButton;
