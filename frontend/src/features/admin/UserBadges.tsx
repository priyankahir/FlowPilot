import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { PlanId } from "@/features/billing/billing.service";

export const AccountStatusBadge = ({ isActive }: { isActive: boolean }) => (
  <Badge variant={isActive ? "success" : "danger"} hasDot>
    {isActive ? "Active" : "Deactivated"}
  </Badge>
);

const PLANS: Record<PlanId, { name: string; variant: BadgeProps["variant"] }> =
  {
    free: { name: "Free", variant: "neutral" },
    pro: { name: "Pro", variant: "info" },
    business: { name: "Business", variant: "primary" },
  };

export const getPlanName = (planId: PlanId): string => PLANS[planId].name;

export const PlanBadge = ({ planId }: { planId: PlanId }) => (
  <Badge variant={PLANS[planId].variant}>{PLANS[planId].name}</Badge>
);
