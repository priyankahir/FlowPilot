"use client";

import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useSignedInUser } from "@/features/auth/CurrentUserProvider";
import { formatDate } from "@/lib/format";
import type { AdminUserDetails } from "./admin.service";
import { getUserActions, type UserAction } from "./userActions";
import { useStartUserAction } from "./UserActionsProvider";
import { getPlanName } from "./UserBadges";

const getFacts = ({
  planId,
  currentPeriodEnd,
  role,
  isActive,
}: AdminUserDetails): Record<UserAction["id"], [string, string]> => ({
  invite: ["Invitation", "Has not chosen a password yet"],
  plan: [
    `${getPlanName(planId)} plan`,
    currentPeriodEnd
      ? `Until ${formatDate(currentPeriodEnd)}`
      : "Without an end date",
  ],
  role: [
    role === "admin" ? "Admin" : "Normal user",
    role === "admin" ? "Can use the admin area" : "No access to the admin area",
  ],
  "sign-out": ["Devices", "If one was lost or stolen"],
  status: [
    isActive ? "Account is active" : "Account is deactivated",
    isActive ? "Can sign in, and audits run" : "No sign-in and no audits",
  ],
});

const UserAccessCard = ({ user }: { user: AdminUserDetails }) => {
  const start = useStartUserAction();
  const isSelf = useSignedInUser().id === user.id;
  const facts = getFacts(user);
  const actions = getUserActions(user, isSelf);

  return (
    <Card className="space-y-4">
      <CardHeader
        title="Plan and access"
        description={
          isSelf
            ? "This is your own account. You have every feature, and only another admin can change your access."
            : "Every change is written to the activity log."
        }
      />
      {actions.length > 0 && (
        <ul className="divide-y divide-(--border-muted)">
          {actions.map((action) => {
            const [title, text] = facts[action.id];
            return (
              <li
                key={action.id}
                className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="font-medium">{title}</p>
                  <p className="text-xs text-(--text-secondary)">{text}</p>
                </div>
                <Button
                  variant={action.isDanger ? "dangerOutline" : "outline"}
                  size="sm"
                  aria-label={action.label}
                  onClick={() => start(user, action)}
                >
                  {action.shortLabel}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};

export default UserAccessCard;
