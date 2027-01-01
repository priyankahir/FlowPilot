"use client";

import ConfirmDialog from "@/components/common/ConfirmDialog";
import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { RoutePaths } from "@/constants/routePaths";
import { getApiErrorMessage } from "@/lib/apiError";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDeleteWebsite, type Website } from "./websites.service";

const DeleteWebsiteCard = ({ website }: { website: Website }) => {
  const router = useRouter();
  const deleteWebsite = useDeleteWebsite(website.id);
  const [isAsking, setIsAsking] = useState(false);

  const confirm = () =>
    deleteWebsite.mutate(undefined, {
      onSuccess: () => {
        showToast("success", `${website.name} deleted`);
        router.replace(RoutePaths.WEBSITES);
      },
      onError: (error) => {
        setIsAsking(false);
        showToast("error", getApiErrorMessage(error));
      },
    });

  return (
    <Card>
      <CardHeader
        title="Delete website"
        description="Deletes its audits too and frees its place in your plan."
        action={
          <Button
            variant="dangerOutline"
            size="sm"
            onClick={() => setIsAsking(true)}
          >
            Delete
          </Button>
        }
      />
      <ConfirmDialog
        isOpen={isAsking}
        onClose={() => setIsAsking(false)}
        onConfirm={confirm}
        isBusy={deleteWebsite.isPending || deleteWebsite.isSuccess}
        title={`Delete ${website.name}?`}
        confirmLabel="Delete website"
      >
        Its settings and all of its audits are deleted from FlowPilot. The
        website itself is not affected.
      </ConfirmDialog>
    </Card>
  );
};

export default DeleteWebsiteCard;
