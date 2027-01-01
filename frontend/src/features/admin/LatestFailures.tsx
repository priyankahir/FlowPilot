"use client";

import CardMessage from "@/components/common/CardMessage";
import LoadError from "@/components/common/LoadError";
import TextLink from "@/components/common/TextLink";
import { Card, CardHeader } from "@/components/ui/card";
import { TableSkeleton } from "@/components/ui/skeleton";
import { getAdminUserPath, RoutePaths } from "@/constants/routePaths";
import { formatAgo } from "@/lib/format";
import { CircleCheck } from "lucide-react";
import { useAllAudits, type AdminAudit } from "./admin.service";
import StartAuditButton from "./StartAuditButton";

const Failure = ({ audit }: { audit: AdminAudit }) => (
  <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-(--card-padding) py-3">
    <div className="min-w-0 flex-1 basis-60">
      <p className="font-medium">{audit.website.name}</p>
      <p className="text-(--text-secondary-strong)">{audit.failureReason}</p>
      <p className="mt-0.5 text-xs text-(--text-secondary)">
        <TextLink href={getAdminUserPath(audit.user.id)}>
          {audit.user.name}
        </TextLink>
        {" · "}
        {formatAgo(audit.finishedAt ?? audit.createdAt)}
      </p>
    </div>
    <StartAuditButton
      websiteId={audit.websiteId}
      websiteName={audit.website.name}
    />
  </li>
);

const LatestFailures = () => {
  const { data, error, isFetching, refetch } = useAllAudits({
    status: "failed",
    pageSize: 4,
  });

  return (
    <Card className="overflow-hidden p-0">
      <CardHeader
        title="Needs attention"
        description="Audits that failed after every attempt."
        action={
          <TextLink href={`${RoutePaths.ADMIN_AUDITS}?status=failed`}>
            View all
          </TextLink>
        }
        className="p-(--card-padding) pb-4"
      />
      {data && data.total > 0 ? (
        <ul className="divide-y divide-(--border-muted) border-t border-(--border-muted)">
          {data.results.map((audit) => (
            <Failure key={audit.id} audit={audit} />
          ))}
        </ul>
      ) : !data && !error ? (
        <TableSkeleton label="Loading failed audits" rows={4} />
      ) : (
        <div className="px-(--card-padding) pb-(--card-padding)">
          {error ? (
            <LoadError
              error={error}
              onRetry={refetch}
              isRetrying={isFetching}
            />
          ) : (
            <CardMessage
              icon={CircleCheck}
              tone="success"
              title="Nothing to do"
              titleAs="h3"
            >
              No audit has failed.
            </CardMessage>
          )}
        </div>
      )}
    </Card>
  );
};

export default LatestFailures;
