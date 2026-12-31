"use client";

import ConfirmDialog from "@/components/common/ConfirmDialog";
import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
    <Card className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0 flex-1 basis-64 space-y-1.5">
        <h2 className="font-semibold">Delete website</h2>
        <p className="text-sm text-(--text-secondary)">
          Frees its place in your plan. This cannot be undone.
        </p>
      </div>
      <Button variant="danger" onClick={() => setIsAsking(true)}>
        Delete
      </Button>
      <ConfirmDialog
        isOpen={isAsking}
        onClose={() => setIsAsking(false)}
        onConfirm={confirm}
        isBusy={deleteWebsite.isPending || deleteWebsite.isSuccess}
        title={`Delete ${website.name}?`}
        confirmLabel="Delete website"
      >
        FlowPilot forgets this website and its settings. The website itself is
        not affected.
      </ConfirmDialog>
    </Card>
  );
};

export default DeleteWebsiteCard;
