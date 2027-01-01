import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAdminUserPath } from "@/constants/routePaths";
import { formatDate } from "@/lib/format";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { AdminUser } from "./admin.service";
import { AccountStatusBadge, PlanName } from "./UserBadges";

const UserRow = ({ user }: { user: AdminUser }) => (
  <TableRow isLink>
    <TableCell className="@max-xl:row-span-2">
      <span className="flex items-center gap-2">
        <Link href={getAdminUserPath(user.id)} className="truncate font-medium">
          {user.name}
        </Link>
        {user.role === "admin" && <Badge variant="primary">Admin</Badge>}
      </span>
      <span className="block truncate text-xs text-(--text-secondary)">
        {user.email}
      </span>
    </TableCell>
    <TableCell className="@max-xl:justify-self-end">
      <AccountStatusBadge isActive={user.isActive} />
    </TableCell>
    <TableCell className="@max-xl:mt-1 @max-xl:justify-self-end @max-xl:text-xs">
      <PlanName planId={user.planId} />
    </TableCell>
    <TableCell className="text-(--text-secondary) @max-4xl:hidden">
      {user.websiteCount}
    </TableCell>
    <TableCell className="text-(--text-secondary) @max-4xl:hidden">
      {formatDate(user.createdAt)}
    </TableCell>
    <TableCell className="@max-xl:hidden">
      <ChevronRight
        className="ml-auto size-4 text-(--text-muted) transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </TableCell>
  </TableRow>
);

const UserTable = ({ users }: { users: AdminUser[] }) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>User</TableHead>
        <TableHead className="w-37 @4xl:w-[17%]">Status</TableHead>
        <TableHead className="w-28 @4xl:w-[13%]">Plan</TableHead>
        <TableHead className="w-[12%] @max-4xl:hidden">Websites</TableHead>
        <TableHead className="w-[19%] @max-4xl:hidden">Joined</TableHead>
        <TableHead className="w-12">
          <span className="sr-only">Open</span>
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {users.map((user) => (
        <UserRow key={user.id} user={user} />
      ))}
    </TableBody>
  </Table>
);

export default UserTable;
