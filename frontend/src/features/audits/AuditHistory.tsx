"use client";

import CardMessage from "@/components/common/CardMessage";
import LoadError from "@/components/common/LoadError";
import Pagination from "@/components/common/Pagination";
import { Card, CardHeader } from "@/components/ui/card";
import { ScoreBadge } from "@/components/ui/score";
import { TableSkeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAuditPath } from "@/constants/routePaths";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ScanSearch } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAudits, type Audit } from "./audits.service";
import AuditStatusBadge from "./AuditStatusBadge";

const AuditRow = ({ audit }: { audit: Audit }) => (
  <TableRow isLink>
    <TableCell>
      <Link
        href={getAuditPath(audit.websiteId, audit.id)}
        className="font-medium"
      >
        {formatDateTime(audit.createdAt)}
      </Link>
    </TableCell>
    <TableCell className="text-(--text-secondary) @max-xl:row-start-2 @max-xl:text-xs">
      {audit.trigger === "manual" ? "You" : "Schedule"}
    </TableCell>
    {/* Where there is little room, a finished audit shows only its score. */}
    <TableCell
      className={cn(
        "@max-xl:col-start-2 @max-xl:row-span-2 @max-xl:row-start-1",
        audit.overallScore !== null && "@max-xl:hidden",
      )}
    >
      <AuditStatusBadge audit={audit} />
    </TableCell>
    <TableCell
      className={cn(
        "text-right @max-xl:col-start-2 @max-xl:row-span-2 @max-xl:row-start-1",
        audit.overallScore === null && "@max-xl:hidden",
      )}
    >
      {audit.overallScore !== null && <ScoreBadge score={audit.overallScore} />}
    </TableCell>
  </TableRow>
);

const AuditTable = ({ audits }: { audits: Audit[] }) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Date</TableHead>
        <TableHead className="w-[22%]">Started by</TableHead>
        <TableHead className="w-[26%]">Status</TableHead>
        <TableHead className="w-[16%] text-right">Score</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {audits.map((audit) => (
        <AuditRow key={audit.id} audit={audit} />
      ))}
    </TableBody>
  </Table>
);

type AuditHistoryProps = { websiteId: string; isPaused: boolean };

const AuditHistory = ({ websiteId, isPaused }: AuditHistoryProps) => {
  const [page, setPage] = useState(1);
  const { data, error, isFetching, isPlaceholderData, refetch } = useAudits(
    websiteId,
    page,
  );

  const renderAudits = () => {
    if (data) {
      return data.total === 0 ? (
        <div className="px-(--card-padding) pb-(--card-padding)">
          <CardMessage icon={ScanSearch} title="No audits yet" titleAs="h3">
            {isPaused
              ? "Resume this website to audit it."
              : "The first audit starts by itself within a minute."}
          </CardMessage>
        </div>
      ) : (
        <>
          <AuditTable audits={data.results} />
          <Pagination
            label="Audit pages"
            page={data.page}
            totalPages={data.totalPages}
            isBusy={isPlaceholderData}
            onChange={setPage}
          />
        </>
      );
    }
    return error ? (
      <div className="px-(--card-padding) pb-(--card-padding)">
        <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
      </div>
    ) : (
      <TableSkeleton label="Loading audits" rows={3} isCompact />
    );
  };

  return (
    <Card className="overflow-hidden p-0">
      <CardHeader title="Audits" className="p-(--card-padding) pb-4" />
      {renderAudits()}
    </Card>
  );
};

export default AuditHistory;
