"use client";

import CardMessage from "@/components/common/CardMessage";
import PagedCard from "@/components/common/PagedCard";
import { ScoreBadge } from "@/components/ui/score";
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
  return (
    <PagedCard
      title="Audits"
      itemName="audit"
      query={useAudits(websiteId, page)}
      onPageChange={setPage}
      empty={
        <CardMessage icon={ScanSearch} title="No audits yet" titleAs="h3">
          {isPaused
            ? "Resume this website to audit it."
            : "The first audit starts by itself within a minute."}
        </CardMessage>
      }
    >
      {(audits) => <AuditTable audits={audits} />}
    </PagedCard>
  );
};

export default AuditHistory;
