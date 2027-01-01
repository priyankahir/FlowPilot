import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBytes, formatMilliseconds } from "@/lib/format";
import type { AuditedPage } from "./audits.service";

const getPath = (url: string): string => {
  const { pathname, search } = new URL(url);
  return pathname + search;
};

const PageStatus = ({ status }: Pick<AuditedPage, "status">) => {
  if (!status) return <Badge variant="danger">No answer</Badge>;
  return <Badge variant={status < 400 ? "success" : "danger"}>{status}</Badge>;
};

const PageRow = ({ page }: { page: AuditedPage }) => (
  <TableRow>
    <TableCell className="@max-xl:col-span-2">
      <span className="block truncate font-medium">{getPath(page.url)}</span>
      {page.title && (
        <span className="block truncate text-xs text-(--text-secondary)">
          {page.title}
        </span>
      )}
    </TableCell>
    <TableCell className="@max-xl:mt-2 @max-xl:justify-self-start">
      <PageStatus status={page.status} />
    </TableCell>
    <TableCell className="text-right text-(--text-secondary) @max-xl:mt-2 @max-xl:text-xs">
      {page.responseTimeMs !== undefined &&
        formatMilliseconds(page.responseTimeMs)}
    </TableCell>
    <TableCell className="text-right text-(--text-secondary) @max-xl:hidden">
      {page.sizeBytes !== undefined && formatBytes(page.sizeBytes)}
    </TableCell>
  </TableRow>
);

const AuditedPages = ({ pages }: { pages: AuditedPage[] }) => (
  <Card className="overflow-hidden p-0">
    <CardHeader
      title="Pages visited"
      description="The home page and up to five pages that it links to."
      className="p-(--card-padding) pb-4"
    />
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Page</TableHead>
          <TableHead className="w-26">Status</TableHead>
          <TableHead className="w-28 text-right">Response</TableHead>
          <TableHead className="w-28 text-right">HTML</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {pages.map((page) => (
          <PageRow key={page.url} page={page} />
        ))}
      </TableBody>
    </Table>
  </Card>
);

export default AuditedPages;
