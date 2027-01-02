"use client";

import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/apiClient";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDate } from "@/lib/format";
import { useMutation } from "@tanstack/react-query";
import { Download } from "lucide-react";
import type { Payment } from "./billing.service";

// Not a plain link: an expired session is renewed first, and an error is shown here.
async function downloadReceipt(paymentId: string): Promise<void> {
  const { data } = await apiClient.get<Blob>(`/payments/${paymentId}/receipt`, {
    responseType: "blob",
  });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `flowpilot-receipt-${paymentId}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
}

const ReceiptButton = ({ payment }: { payment: Payment }) => {
  const download = useMutation({
    mutationFn: downloadReceipt,
    onError: (error) => showToast("error", getApiErrorMessage(error)),
  });
  return (
    <Button
      variant="outline"
      size="sm"
      leftIcon={Download}
      isLoading={download.isPending}
      aria-label={`Download the receipt of ${formatDate(payment.createdAt)}`}
      onClick={() => download.mutate(payment.id)}
    >
      Receipt
    </Button>
  );
};

export default ReceiptButton;
