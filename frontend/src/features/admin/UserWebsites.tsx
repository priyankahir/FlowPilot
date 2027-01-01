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
import type { Website } from "@/features/websites/websites.service";
import WebsiteStatusBadge from "@/features/websites/WebsiteStatusBadge";
import { formatDateTime } from "@/lib/format";
import { Globe } from "lucide-react";
import { useState } from "react";
import { useUserWebsites } from "./admin.service";

const WebsiteRow = ({ website }: { website: Website }) => (
  <TableRow>
    <TableCell className="@max-xl:row-span-2">
      <span className="block truncate font-medium">{website.name}</span>
      <span className="block truncate text-xs text-(--text-secondary)">
        {website.url}
      </span>
    </TableCell>
    <TableCell className="@max-xl:justify-self-end">
      <WebsiteStatusBadge website={website} />
    </TableCell>
    <TableCell className="@max-xl:mt-1 @max-xl:justify-self-end">
      {website.latestScore === null ? (
        <span className="text-xs text-(--text-secondary)">No score yet</span>
      ) : (
        <ScoreBadge score={website.latestScore} />
      )}
    </TableCell>
    <TableCell className="text-(--text-secondary) @max-3xl:hidden">
      {website.lastAuditedAt && formatDateTime(website.lastAuditedAt)}
    </TableCell>
  </TableRow>
);

/** Without links: the pages of a website belong to its owner. */
const UserWebsites = ({ userId }: { userId: string }) => {
  const [page, setPage] = useState(1);
  return (
    <PagedCard
      title="Websites"
      itemName="website"
      query={useUserWebsites(userId, page)}
      onPageChange={setPage}
      empty={
        <CardMessage icon={Globe} title="No websites" titleAs="h3">
          This user has not added a website.
        </CardMessage>
      }
    >
      {(websites) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Website</TableHead>
              <TableHead className="w-37">Status</TableHead>
              <TableHead className="w-28">Score</TableHead>
              <TableHead className="w-[26%] @max-3xl:hidden">
                Last audit
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {websites.map((website) => (
              <WebsiteRow key={website.id} website={website} />
            ))}
          </TableBody>
        </Table>
      )}
    </PagedCard>
  );
};

export default UserWebsites;
