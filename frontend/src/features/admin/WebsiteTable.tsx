import { ScoreBadge } from "@/components/ui/score";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Website } from "@/features/websites/websites.service";
import WebsiteStatusBadge from "@/features/websites/WebsiteStatusBadge";
import { formatAgo } from "@/lib/format";
import type { Person } from "./admin.service";
import PersonCell from "./PersonCell";
import WebsiteActionsMenu from "./WebsiteActionsMenu";

type Row = Website & { user?: Person };

const WebsiteRow = ({ website }: { website: Row }) => (
  <TableRow>
    <TableCell>
      <span className="block truncate font-medium">{website.name}</span>
      <span className="block truncate text-xs text-(--text-secondary)">
        {website.url}
      </span>
    </TableCell>
    {website.user && (
      <TableCell className="@max-xl:order-4 @max-xl:col-span-2 @max-xl:mt-2">
        <PersonCell user={website.user} />
      </TableCell>
    )}
    <TableCell className="@max-xl:order-3 @max-xl:col-span-2 @max-xl:mt-2">
      <span className="flex gap-2">
        <WebsiteStatusBadge website={website} />
        {website.latestScore !== null && (
          <ScoreBadge score={website.latestScore} className="@xl:hidden" />
        )}
      </span>
    </TableCell>
    <TableCell className="@max-xl:hidden">
      {website.latestScore === null ? (
        <span className="text-(--text-secondary)">None</span>
      ) : (
        <ScoreBadge score={website.latestScore} />
      )}
    </TableCell>
    <TableCell className="text-(--text-secondary) @max-3xl:hidden">
      {website.lastAuditedAt ? formatAgo(website.lastAuditedAt) : "Not yet"}
    </TableCell>
    <TableCell className="text-right @max-xl:-mr-2">
      <WebsiteActionsMenu website={website} />
    </TableCell>
  </TableRow>
);

/** With a column for the owner if the websites belong to several users. */
const WebsiteTable = ({ websites }: { websites: Row[] }) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Website</TableHead>
        {websites[0]?.user && <TableHead className="w-[28%]">Owner</TableHead>}
        <TableHead className="w-36">Status</TableHead>
        <TableHead className="w-20">Score</TableHead>
        <TableHead className="w-36 @max-3xl:hidden">Last audit</TableHead>
        <TableHead className="w-18">
          <span className="sr-only">Actions</span>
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
