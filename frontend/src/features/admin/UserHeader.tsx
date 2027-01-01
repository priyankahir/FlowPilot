import Avatar from "@/components/common/Avatar";
import KeyFigure from "@/components/common/KeyFigure";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatAgo, formatDate, formatPrice } from "@/lib/format";
import type { AdminUserDetails } from "./admin.service";
import { AccountStatusBadge, getPlanName } from "./UserBadges";

/** Who it is and what matters about the account, at a glance. */
const UserHeader = ({ user }: { user: AdminUserDetails }) => (
  <Card className="dark midnight-panel mb-6 overflow-hidden p-0">
    <div className="flex items-center gap-4 p-(--card-padding)">
      <Avatar name={user.name} size="lg" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h1 className="text-2xl font-semibold wrap-anywhere">{user.name}</h1>
          <span className="flex gap-2">
            <AccountStatusBadge isActive={user.isActive} />
            {user.role === "admin" && <Badge variant="primary">Admin</Badge>}
          </span>
        </div>
        <p className="mt-1 wrap-anywhere text-(--text-secondary)">
          {user.email}
        </p>
      </div>
    </div>
    {/* Every part has a line above and before it. The outer one is cut off by the card. */}
    <div className="-ml-px grid grid-cols-2 *:border-t *:border-l *:border-(--border-default) *:p-(--card-padding) @4xl/main:grid-cols-4">
      <KeyFigure label="Plan" value={getPlanName(user.planId)}>
        {user.currentPeriodEnd
          ? `Until ${formatDate(user.currentPeriodEnd)}`
          : "Without an end date"}
      </KeyFigure>
      <KeyFigure
        label="Paid in total"
        value={formatPrice(user.paid.amount, user.paid.currency)}
      >
        Simulated payments
      </KeyFigure>
      <KeyFigure label="Websites" value={user.websiteCount}>
        Active and paused
      </KeyFigure>
      <KeyFigure
        label="Last seen"
        value={user.lastSeenAt ? formatAgo(user.lastSeenAt) : "Over a week ago"}
      >
        Joined {formatDate(user.createdAt)}
      </KeyFigure>
    </div>
  </Card>
);

export default UserHeader;
