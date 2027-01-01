import Avatar from "@/components/common/Avatar";
import TextLink from "@/components/common/TextLink";
import { getAdminUserPath } from "@/constants/routePaths";
import type { Person } from "./admin.service";

/** Whose website, audit or payment it is, in a table. */
const PersonCell = ({ user }: { user: Person }) => (
  <span className="flex min-w-0 items-center gap-2.5">
    <Avatar name={user.name} />
    <span className="min-w-0">
      <TextLink
        href={getAdminUserPath(user.id)}
        className="block truncate text-(--text-primary)"
      >
        {user.name}
      </TextLink>
      <span className="block truncate text-xs text-(--text-secondary)">
        {user.isActive ? user.email : "Deactivated"}
      </span>
    </span>
  </span>
);

export default PersonCell;
