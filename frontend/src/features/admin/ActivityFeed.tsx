import TextLink from "@/components/common/TextLink";
import { getAdminUserPath } from "@/constants/routePaths";
import { formatAgo, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  CreditCard,
  LogOut,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  ShieldX,
  UserCheck,
  UserPlus,
  UserX,
  type LucideIcon,
} from "lucide-react";
import type { AdminAction } from "./admin.service";

type Look = {
  icon: LucideIcon;
  tone?: "danger" | "success";
  words: (detail: string) => [string, string?];
};

const LOOKS: Record<AdminAction["action"], Look> = {
  user_invited: {
    icon: UserPlus,
    words: (role) => [
      "added",
      `as ${role === "admin" ? "an admin" : "a user"}`,
    ],
  },
  user_activated: {
    icon: UserCheck,
    tone: "success",
    words: () => ["activated the account of"],
  },
  user_deactivated: {
    icon: UserX,
    tone: "danger",
    words: () => ["deactivated the account of"],
  },
  admin_added: { icon: ShieldCheck, words: () => ["made", "an admin"] },
  admin_removed: {
    icon: ShieldX,
    words: () => ["removed the admin role of"],
  },
  plan_changed: {
    icon: CreditCard,
    words: (plan) => ["changed the plan of", `to ${plan}`],
  },
  user_signed_out: { icon: LogOut, words: () => ["signed", "out everywhere"] },
  website_paused: {
    icon: Pause,
    words: (website) => [`paused “${website}” of`],
  },
  website_resumed: {
    icon: Play,
    words: (website) => [`resumed “${website}” of`],
  },
  audit_started: {
    icon: RefreshCw,
    words: (website) => [`started an audit of “${website}” for`],
  },
};

const Entry = ({ entry }: { entry: AdminAction }) => {
  const { icon: Icon, tone, words } = LOOKS[entry.action];
  const [before, after] = words(entry.detail ?? "");
  return (
    <li className="group relative flex gap-3 pb-5 last:pb-0">
      <span
        className="absolute top-8 bottom-0 left-4 w-px bg-(--border-default) group-last:hidden"
        aria-hidden
      />
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full bg-(--bg-muted) text-(--text-secondary-strong)",
          tone === "danger" && "bg-(--danger-bg) text-(--danger-icon)",
          tone === "success" && "bg-(--success-bg) text-(--success-icon)",
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 pt-1">
        <p className="wrap-anywhere">
          <strong className="font-medium">{entry.admin.name}</strong> {before}{" "}
          <TextLink href={getAdminUserPath(entry.user.id)}>
            {entry.user.name}
          </TextLink>
          {after && ` ${after}`}
        </p>
        <time
          dateTime={entry.createdAt}
          title={formatDateTime(entry.createdAt)}
          className="text-xs text-(--text-secondary)"
        >
          {formatAgo(entry.createdAt)}
        </time>
      </div>
    </li>
  );
};

const ActivityFeed = ({ entries }: { entries: AdminAction[] }) => (
  <ol>
    {entries.map((entry) => (
      <Entry key={entry.id} entry={entry} />
    ))}
  </ol>
);

export default ActivityFeed;
