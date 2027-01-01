"use client";

import { Detail, DetailList } from "@/components/common/DetailList";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/apiError";
import { CircleAlert, RefreshCw } from "lucide-react";
import { useSystemHealth } from "./system-status.service";

const ServiceState = ({ isUp }: { isUp: boolean }) => (
  <Badge variant={isUp ? "success" : "danger"} hasDot>
    {isUp ? "Operational" : "Unavailable"}
  </Badge>
);

const SystemStatusCard = () => {
  const { data, error, isPending, isFetching, refetch } = useSystemHealth();

  return (
    <Card className="space-y-4">
      <CardHeader
        title="System status"
        action={
          <Button
            variant="outline"
            size="sm"
            leftIcon={RefreshCw}
            isLoading={isFetching}
            onClick={() => void refetch()}
          >
            Refresh
          </Button>
        }
      />
      <div aria-live="polite" aria-busy={isPending}>
        {isPending ? (
          <Skeleton className="h-18" />
        ) : error ? (
          <p className="flex items-start gap-2.5">
            <CircleAlert
              className="mt-0.5 size-4 shrink-0 text-(--danger-icon)"
              aria-hidden
            />
            {getApiErrorMessage(error)}
          </p>
        ) : (
          <DetailList>
            <Detail label="API">
              <ServiceState isUp />
            </Detail>
            <Detail label="Database">
              <ServiceState isUp={data.database === "up"} />
            </Detail>
          </DetailList>
        )}
      </div>
    </Card>
  );
};

export default SystemStatusCard;
