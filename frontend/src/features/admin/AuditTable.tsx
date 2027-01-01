import { ScoreBadge } from "@/components/ui/score";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import AuditStatusBadge from "@/features/audits/AuditStatusBadge";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AdminAudit } from "./admin.service";
import PersonCell from "./PersonCell";
import StartAuditButton from "./StartAuditButton";

const AuditRow = ({ audit }: { audit: AdminAudit }) => (
  <TableRow>
    <TableCell className="min-w-0">
      <span className="block truncate font-medium">{audit.website.name}</span>
      <span
        className={cn(
          "block text-xs text-(--text-secondary)",
          audit.failureReason ? "@xl:line-clamp-2" : "truncate",
        )}
      >
        {audit.failureReason ?? audit.website.url}
      </span>
    </TableCell>
    <TableCell className="@max-xl:order-4 @max-xl:col-span-2 @max-xl:mt-2">
      <PersonCell user={audit.user} />
    </TableCell>
    <TableCell>
      <AuditStatusBadge audit={audit} />
    </TableCell>
    <TableCell className="text-(--text-secondary) @max-3xl:hidden">
      {formatDateTime(audit.createdAt)}
    </TableCell>
    <TableCell className="text-right @max-xl:order-5 @max-xl:col-span-2 @max-xl:mt-2 @max-xl:text-left @max-xl:empty:hidden">
      {audit.status === "failed" ? (
        <StartAuditButton
          websiteId={audit.websiteId}
          websiteName={audit.website.name}
        />
      ) : (
        audit.overallScore !== null && <ScoreBadge score={audit.overallScore} />
      )}
    </TableCell>
  </TableRow>
);

const AuditTable = ({ audits }: { audits: AdminAudit[] }) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Website</TableHead>
        <TableHead className="w-[27%]">Owner</TableHead>
        <TableHead className="w-33">Status</TableHead>
        <TableHead className="w-46 @max-3xl:hidden">Started</TableHead>
        <TableHead className="w-34 text-right">Result</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {audits.map((audit) => (
        <AuditRow key={audit.id} audit={audit} />
      ))}
    </TableBody>
  </Table>
);

export default AuditTable;
