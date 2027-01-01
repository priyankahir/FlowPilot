import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getWebsitePath } from "@/constants/routePaths";
import { formatDate, formatInterval } from "@/lib/format";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Website } from "./websites.service";
import WebsiteStatusBadge from "./WebsiteStatusBadge";

const WebsiteRow = ({ website }: { website: Website }) => (
  <TableRow isLink>
    <TableCell className="@max-xl:row-span-2">
      <Link
        href={getWebsitePath(website.id)}
        className="block truncate font-medium"
      >
        {website.name}
      </Link>
      <span className="block truncate text-xs text-(--text-secondary)">
        {website.url}
      </span>
    </TableCell>
    <TableCell className="@max-xl:justify-self-end">
      <WebsiteStatusBadge website={website} />
    </TableCell>
    <TableCell className="text-(--text-secondary) @max-xl:justify-self-end @max-xl:text-xs">
      Every {formatInterval(website.auditIntervalMinutes)}
    </TableCell>
    <TableCell className="text-(--text-secondary) @max-4xl:hidden">
      {formatDate(website.createdAt)}
    </TableCell>
    <TableCell className="@max-xl:hidden">
      <ChevronRight
        className="ml-auto size-4 text-(--text-muted) transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </TableCell>
  </TableRow>
);

const WebsiteTable = ({ websites }: { websites: Website[] }) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Website</TableHead>
        <TableHead className="w-37 @4xl:w-[21%]">Status</TableHead>
        <TableHead className="w-35 @4xl:w-[21%]">Audit interval</TableHead>
        <TableHead className="w-[19%] @max-4xl:hidden">Added</TableHead>
        <TableHead className="w-12">
          <span className="sr-only">Open</span>
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {websites.map((website) => (
        <WebsiteRow key={website.id} website={website} />
      ))}
    </TableBody>
  </Table>
);

export default WebsiteTable;
