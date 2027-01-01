"use client";

import { Detail, DetailList } from "@/components/common/DetailList";
import TextLink from "@/components/common/TextLink";
import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardSplit } from "@/components/ui/card";
import { ScoreBadge } from "@/components/ui/score";
import { RoutePaths } from "@/constants/routePaths";
import { getApiErrorMessage } from "@/lib/apiError";
import {
  formatDate,
  formatDateTime,
  formatInterval,
  formatUpcoming,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import { Pause, Play } from "lucide-react";
import { useUpdateWebsite, type Website } from "./websites.service";
import WebsiteStatusBadge from "./WebsiteStatusBadge";

type WebsiteStatusCardProps = { website: Website; className?: string };

const WebsiteStatusCard = ({ website, className }: WebsiteStatusCardProps) => {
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
    <Card className={cn("space-y-4", className)}>
      <CardHeader
        title="Status"
        action={<WebsiteStatusBadge website={website} />}
      />
      <CardSplit>
        <div className="space-y-4">
          <p className="text-(--text-secondary)">
            {isActive &&
              "Audits start by themselves at the interval of this website."}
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
          <Button
            variant="outline"
            leftIcon={isActive ? Pause : Play}
            isLoading={updateWebsite.isPending}
            onClick={toggle}
          >
            {isActive ? "Pause" : "Resume"}
          </Button>
        </div>
        <DetailList>
          {website.latestScore !== null && (
            <Detail label="Latest score">
              <ScoreBadge score={website.latestScore} />
            </Detail>
          )}
          {website.lastAuditedAt && (
            <Detail label="Last audit">
              {formatDateTime(website.lastAuditedAt)}
            </Detail>
          )}
          {website.nextAuditAt && (
            <Detail label="Next audit">
              {formatUpcoming(website.nextAuditAt)}
            </Detail>
          )}
          <Detail label="Audit interval">
            Every {formatInterval(website.auditIntervalMinutes)}
          </Detail>
          <Detail label="Added on">{formatDate(website.createdAt)}</Detail>
        </DetailList>
      </CardSplit>
    </Card>
  );
};

export default WebsiteStatusCard;
