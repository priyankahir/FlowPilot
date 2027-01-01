import CardMessage from "@/components/common/CardMessage";
import TextLink from "@/components/common/TextLink";
import { Card, CardHeader } from "@/components/ui/card";
import { getAdminUserPath } from "@/constants/routePaths";
import { formatDateTime } from "@/lib/format";
import { CircleCheck } from "lucide-react";
import type { AuditFailure } from "./admin.service";

const LatestFailures = ({ failures }: { failures: AuditFailure[] }) => (
  <Card className="overflow-hidden p-0">
    <CardHeader
      title="Latest failed audits"
      className="p-(--card-padding) pb-4"
    />
    {failures.length === 0 ? (
      <div className="px-(--card-padding) pb-(--card-padding)">
        <CardMessage
          icon={CircleCheck}
          tone="success"
          title="No failed audits"
          titleAs="h3"
        >
          Every audit of the last two weeks reached its website.
        </CardMessage>
      </div>
    ) : (
      <ul className="divide-y divide-(--border-muted) border-t border-(--border-muted)">
        {failures.map(({ id, website, user, reason, failedAt }) => (
          <li
            key={id}
            className="grid gap-x-6 gap-y-1 px-(--card-padding) py-3 @2xl/main:grid-cols-[minmax(0,1fr)_auto]"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">{website.name}</p>
              <p className="truncate text-xs text-(--text-secondary)">
                {website.url}
              </p>
            </div>
            <p className="text-xs text-(--text-secondary) @2xl/main:text-right">
              <TextLink href={getAdminUserPath(user.id)}>{user.name}</TextLink>
              <span className="@max-2xl/main:before:content-['_·_'] @2xl/main:mt-0.5 @2xl/main:block">
                {formatDateTime(failedAt)}
              </span>
            </p>
            {reason && (
              <p className="text-(--text-secondary-strong) @2xl/main:col-span-2">
                {reason}
              </p>
            )}
          </li>
        ))}
      </ul>
    )}
  </Card>
);

export default LatestFailures;
