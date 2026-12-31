"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import { RefreshCw } from "lucide-react";
import { useSystemHealth } from "./system-status.service";

const StatusRow = ({ label, isUp }: { label: string; isUp: boolean }) => (
  <li className="flex items-center justify-between py-3 text-sm">
    <span className="text-(--text-secondary)">{label}</span>
    <span
      className={cn(
        "rounded-lg px-2 py-1 font-medium",
        isUp
          ? "bg-(--success-bg) text-(--success-text)"
          : "bg-(--rejected-bg) text-(--rejected-text)",
      )}
    >
      {isUp ? "Operational" : "Unavailable"}
    </span>
  </li>
);

const SystemStatusCard = () => {
  const { data, error, isPending, isFetching, refetch } = useSystemHealth();

  return (
    <Card>
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-semibold">System status</h2>
        <Button
          variant="outline"
          size="sm"
          leftIcon={RefreshCw}
          isLoading={isFetching}
          onClick={() => void refetch()}
        >
          Refresh
        </Button>
      </div>
      <div className="mt-2" aria-live="polite" aria-busy={isPending}>
        {isPending ? (
          <div className="space-y-4 py-3">
            <Skeleton className="h-6" />
            <Skeleton className="h-6" />
          </div>
        ) : error ? (
          <p className="py-3 text-sm text-(--rejected-icon)">
            {getApiErrorMessage(error)}
          </p>
        ) : (
          <ul className="divide-y divide-(--border-muted)">
            <StatusRow label="API" isUp />
            <StatusRow label="Database" isUp={data.database === "up"} />
          </ul>
        )}
      </div>
    </Card>
  );
};

export default SystemStatusCard;
