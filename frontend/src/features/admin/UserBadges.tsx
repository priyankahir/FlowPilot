import { Badge } from "@/components/ui/badge";
import type { PlanId } from "@/features/billing/billing.service";

export const AccountStatusBadge = ({ isActive }: { isActive: boolean }) =>
  isActive ? (
    <Badge variant="success" hasDot>
      Active
    </Badge>
  ) : (
    <Badge variant="danger" hasDot>
      Deactivated
    </Badge>
  );

export const PlanName = ({ planId }: { planId: PlanId }) => (
  <span className="capitalize">{planId}</span>
);
