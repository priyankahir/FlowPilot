"use client";

import Avatar from "@/components/common/Avatar";
import LoadError from "@/components/common/LoadError";
import TextLink from "@/components/common/TextLink";
import { Card, CardHeader } from "@/components/ui/card";
import { CardSkeleton } from "@/components/ui/skeleton";
import { getAdminUserPath, RoutePaths } from "@/constants/routePaths";
import { formatAgo } from "@/lib/format";
import Link from "next/link";
import { useUsers } from "./admin.service";
import { PlanBadge } from "./UserBadges";

const NewestUsers = () => {
  const { data, error, isFetching, refetch } = useUsers({ pageSize: 5 });
  if (!data && !error) return <CardSkeleton className="h-88" />;

  return (
    <Card className="overflow-hidden p-0">
      <CardHeader
        title="Newest users"
        action={<TextLink href={RoutePaths.ADMIN_USERS}>View all</TextLink>}
        className="p-(--card-padding) pb-2"
      />
      {data ? (
        <ul className="pb-2">
          {data.results.map((user) => (
            <li key={user.id}>
              <Link
                href={getAdminUserPath(user.id)}
                className="flex items-center gap-3 px-(--card-padding) py-2 -outline-offset-2 transition-colors hover:bg-(--bg-surface-hover)"
              >
                <Avatar name={user.name} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {user.name}
                  </span>
                  <span className="block truncate text-xs text-(--text-secondary)">
                    {formatAgo(user.createdAt)}
                  </span>
                </span>
                <PlanBadge planId={user.planId} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        error && (
          <div className="px-(--card-padding) pb-(--card-padding)">
            <LoadError
              error={error}
              onRetry={refetch}
              isRetrying={isFetching}
            />
          </div>
        )
      )}
    </Card>
  );
};

export default NewestUsers;
