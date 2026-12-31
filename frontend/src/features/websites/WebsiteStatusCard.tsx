"use client";

import TextLink from "@/components/common/TextLink";
import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RoutePaths } from "@/constants/routePaths";
import { getApiErrorMessage } from "@/lib/apiError";
import { Pause, Play } from "lucide-react";
import { useUpdateWebsite, type Website } from "./websites.service";
import WebsiteStatusBadge from "./WebsiteStatusBadge";

const WebsiteStatusCard = ({ website }: { website: Website }) => {
  const updateWebsite = useUpdateWebsite(website.id);
  const isActive = website.status === "active";

  const toggle = () =>
    updateWebsite.mutate(
      { status: isActive ? "paused" : "active" },
      {
        onSuccess: ({ status }) =>
          showToast(
            "success",
            status === "active" ? "Website resumed" : "Website paused",
          ),
        onError: (error) => showToast("error", getApiErrorMessage(error)),
      },
    );

  return (
    <Card className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0 flex-1 basis-64 space-y-1.5">
        <div className="flex items-center gap-3">
          <h2 className="font-semibold">Status</h2>
          <WebsiteStatusBadge website={website} />
        </div>
        <p className="text-sm text-(--text-secondary)">
          {isActive && "It will be audited once audits are available."}
          {!isActive &&
            !website.isPausedByPlan &&
            "It will not be audited until you resume it."}
          {website.isPausedByPlan && (
            <>
              Your plan allows fewer active websites. Pause another one to
              resume this one, or{" "}
              <TextLink href={RoutePaths.BILLING}>upgrade</TextLink>.
            </>
          )}
        </p>
      </div>
      <Button
        variant="outline"
        leftIcon={isActive ? Pause : Play}
        isLoading={updateWebsite.isPending}
        onClick={toggle}
      >
        {isActive ? "Pause" : "Resume"}
      </Button>
    </Card>
  );
};

export default WebsiteStatusCard;
