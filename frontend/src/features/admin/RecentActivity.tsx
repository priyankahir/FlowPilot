"use client";

import TextLink from "@/components/common/TextLink";
import { Card, CardHeader } from "@/components/ui/card";
import { CardSkeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import ActivityFeed from "./ActivityFeed";
import { useActivity } from "./admin.service";

/** Left out if it cannot be loaded: the log itself explains why. */
const RecentActivity = () => {
  const { data, isPending } = useActivity({ pageSize: 4 });
  if (isPending) return <CardSkeleton className="h-64" />;
  if (!data) return null;

  return (
    <Card className="space-y-4">
      <CardHeader
        title="Recent changes"
        action={<TextLink href={RoutePaths.ADMIN_ACTIVITY}>View all</TextLink>}
      />
      {data.total > 0 ? (
        <ActivityFeed entries={data.results} />
      ) : (
        <p className="text-(--text-secondary)">
          What admins change on accounts is listed here.
        </p>
      )}
    </Card>
  );
};

export default RecentActivity;
