import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { PlanId } from "@/features/billing/billing.service";
import { formatAgo } from "@/lib/format";
import type { AdminUser } from "./admin.service";

export const AccountStatusBadge = ({
  isActive,
  isInvited,
}: Pick<AdminUser, "isActive" | "isInvited">) => {
  if (!isActive) {
    return (
      <Badge variant="danger" hasDot>
        Deactivated
      </Badge>
    );
  }
  return (
    <Badge variant={isInvited ? "info" : "success"} hasDot>
      {isInvited ? "Invited" : "Active"}
    </Badge>
  );
};

const PLANS: Record<PlanId, { name: string; variant: BadgeProps["variant"] }> =
  {
    free: { name: "Free", variant: "neutral" },
    pro: { name: "Pro", variant: "info" },
    business: { name: "Business", variant: "primary" },
  };

export const getPlanName = (planId: PlanId | null): string =>
  planId ? PLANS[planId].name : "Admin access";

export const PlanBadge = ({ planId }: { planId: PlanId | null }) => (
  <Badge variant={planId ? PLANS[planId].variant : "neutral"}>
    {getPlanName(planId)}
  </Badge>
);

export const describeLastSeen = ({
  lastSeenAt,
  isInvited,
}: Pick<AdminUser, "lastSeenAt" | "isInvited">): string => {
  if (lastSeenAt) return formatAgo(lastSeenAt);
  return isInvited ? "Never" : "Over a week ago";
};
