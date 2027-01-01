import Avatar from "@/components/common/Avatar";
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
import { formatAgo, formatDate } from "@/lib/format";
import Link from "next/link";
import type { AdminUser } from "./admin.service";
import UserActionsMenu from "./UserActionsMenu";
import { AccountStatusBadge, PlanBadge } from "./UserBadges";

const UserRow = ({ user }: { user: AdminUser }) => (
  <TableRow isLink>
    <TableCell>
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={user.name} size="md" />
        <div className="min-w-0">
          <span className="flex items-center gap-2">
            <Link
              href={getAdminUserPath(user.id)}
              className="truncate font-medium"
            >
              {user.name}
            </Link>
            {user.role === "admin" && (
              <Badge variant="primary" className="h-5 px-1.5">
                Admin
              </Badge>
            )}
          </span>
          <span className="block truncate text-xs text-(--text-secondary)">
            {user.email}
          </span>
        </div>
      </div>
    </TableCell>
    <TableCell className="@max-xl:order-3 @max-xl:col-span-2 @max-xl:mt-2 @max-xl:pl-12">
      <span className="flex gap-2">
        <AccountStatusBadge isActive={user.isActive} />
        <span className="@xl:hidden">
          <PlanBadge planId={user.planId} />
        </span>
      </span>
    </TableCell>
    <TableCell className="@max-xl:hidden">
      <PlanBadge planId={user.planId} />
    </TableCell>
    <TableCell className="@max-4xl:hidden">{user.websiteCount}</TableCell>
    <TableCell className="text-(--text-secondary) @max-3xl:hidden">
      {user.lastSeenAt ? formatAgo(user.lastSeenAt) : "Over a week ago"}
    </TableCell>
    <TableCell className="text-(--text-secondary) @max-5xl:hidden">
      {formatDate(user.createdAt)}
    </TableCell>
    {/* Above the link that covers the row. */}
    <TableCell className="relative z-10 text-right @max-xl:-mr-2">
      <UserActionsMenu user={user} />
    </TableCell>
  </TableRow>
);

const UserTable = ({ users }: { users: AdminUser[] }) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>User</TableHead>
        <TableHead className="w-36">Status</TableHead>
        <TableHead className="w-28">Plan</TableHead>
        <TableHead className="w-24 @max-4xl:hidden">Websites</TableHead>
        <TableHead className="w-40 @max-3xl:hidden">Last seen</TableHead>
        <TableHead className="w-44 @max-5xl:hidden">Joined</TableHead>
        <TableHead className="w-18">
          <span className="sr-only">Actions</span>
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
