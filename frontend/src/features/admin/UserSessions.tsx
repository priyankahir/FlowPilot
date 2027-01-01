"use client";

import CardMessage from "@/components/common/CardMessage";
import LoadError from "@/components/common/LoadError";
import { TableSkeleton } from "@/components/ui/skeleton";
import { formatAgo, formatDateTime } from "@/lib/format";
import { LogOut, MonitorSmartphone } from "lucide-react";
import { useUserSessions } from "./admin.service";
import { describeDevice } from "./describeDevice";

const UserSessions = ({ userId }: { userId: string }) => {
  const { data, error, isFetching, refetch } = useUserSessions(userId);

  if (data && data.length > 0) {
    return (
      <ul className="divide-y divide-(--border-muted) border-t border-(--border-muted)">
        {data.map(({ userAgent, signedInAt, lastUsedAt }) => (
          <li
            key={signedInAt}
            className="flex items-center gap-3 px-(--card-padding) py-3"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-(--bg-muted) text-(--text-secondary-strong)">
              <MonitorSmartphone className="size-4.5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="font-medium">{describeDevice(userAgent)}</p>
              <p className="text-xs text-(--text-secondary)">
                Used {formatAgo(lastUsedAt).toLowerCase()} · signed in{" "}
                {formatDateTime(signedInAt)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    );
  }
  if (!data && !error) {
    return <TableSkeleton label="Loading devices" rows={2} />;
  }
  return (
    <div className="p-(--card-padding) pt-0">
      {error ? (
        <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
      ) : (
        <CardMessage icon={LogOut} title="Not signed in" titleAs="h3">
          This user is not signed in on any device.
        </CardMessage>
      )}
    </div>
  );
};

export default UserSessions;
