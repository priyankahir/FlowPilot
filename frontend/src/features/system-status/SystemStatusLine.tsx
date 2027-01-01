"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import { CircleAlert, RefreshCw } from "lucide-react";
import { useSystemHealth } from "./system-status.service";

const Service = ({ name, isUp }: { name: string; isUp: boolean }) => (
  <span className="flex items-center gap-2 whitespace-nowrap">
    <span
      className={cn(
        "size-2 rounded-full",
        isUp ? "bg-(--success-icon)" : "bg-(--danger-icon)",
      )}
      aria-hidden
    />
    {name} {isUp ? "operational" : "unavailable"}
  </span>
);

/** SystemStatusCard in one line, for the footer of the public pages. */
const SystemStatusLine = () => {
  const { data, error, isPending, isFetching, refetch } = useSystemHealth();

  return (
    <div className="flex items-center gap-2">
      <div aria-live="polite" aria-busy={isPending}>
        {isPending ? (
          <Skeleton className="h-5 w-72" />
        ) : error ? (
          <p className="flex items-start gap-2.5">
            <CircleAlert
              className="mt-0.5 size-4 shrink-0 text-(--danger-icon)"
              aria-hidden
            />
            {getApiErrorMessage(error)}
          </p>
        ) : (
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <Service name="API" isUp />
            <Service name="Database" isUp={data.database === "up"} />
          </div>
        )}
      </div>
      <Button
        variant="ghost"
        size="icon"
        leftIcon={RefreshCw}
        aria-label="Refresh system status"
        isLoading={isFetching}
        onClick={() => void refetch()}
        className="-mr-3.5 lg:-mr-2.5"
      />
    </div>
  );
};

export default SystemStatusLine;
