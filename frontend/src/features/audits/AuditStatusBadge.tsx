import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { Audit } from "./audits.service";

type State = { label: string; variant: BadgeProps["variant"] };

const STATES: Record<Audit["status"], State> = {
  pending: { label: "Waiting", variant: "neutral" },
  processing: { label: "Running", variant: "primary" },
  completed: { label: "Completed", variant: "success" },
  failed: { label: "Failed", variant: "danger" },
};
const RETRYING: State = { label: "Trying again", variant: "warning" };

const AuditStatusBadge = ({ audit }: { audit: Audit }) => {
  const { label, variant } = audit.retryAt ? RETRYING : STATES[audit.status];
  return (
    <Badge variant={variant} hasDot>
      {label}
    </Badge>
  );
};

export default AuditStatusBadge;
