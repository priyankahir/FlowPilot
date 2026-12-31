import { Badge } from "@/components/ui/badge";
import type { Website } from "./websites.service";

const WebsiteStatusBadge = ({
  website: { status, isPausedByPlan },
}: {
  website: Website;
}) => {
  if (status === "active") return <Badge variant="success">Active</Badge>;
  return isPausedByPlan ? (
    <Badge variant="warning">Paused by plan</Badge>
  ) : (
    <Badge>Paused</Badge>
  );
};

export default WebsiteStatusBadge;
