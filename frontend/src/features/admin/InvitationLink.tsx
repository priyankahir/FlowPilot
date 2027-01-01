"use client";

import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/lib/format";
import { Copy } from "lucide-react";
import type { Invitation } from "./admin.service";

type InvitationLinkProps = { invitation: Invitation; onClose: () => void };

const InvitationLink = ({
  invitation: { url, expiresAt },
  onClose,
}: InvitationLinkProps) => {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      showToast("success", "Link copied");
    } catch {
      showToast("error", "Select the link and copy it yourself");
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-(--text-secondary-strong)">
        Send this link to the new user. It opens a page where they choose their
        own password. It works once, until {formatDateTime(expiresAt)}, and is
        not shown again.
      </p>
      <Input
        aria-label="Invitation link"
        readOnly
        value={url}
        onFocus={({ target }) => target.select()}
      />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          Done
        </Button>
        <Button leftIcon={Copy} onClick={() => void copy()}>
          Copy link
        </Button>
      </div>
    </div>
  );
};

export default InvitationLink;
