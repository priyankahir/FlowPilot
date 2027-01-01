import { Badge } from "@/components/ui/badge";
import type { Website } from "./websites.service";

const WebsiteStatusBadge = ({
  website: { status, isPausedByPlan },
}: {
  website: Website;
}) => {
  if (status === "active") {
    return (
      <Badge variant="success" hasDot>
        Active
      </Badge>
    );
  }
  return isPausedByPlan ? (
    <Badge variant="warning" hasDot>
      Paused by plan
    </Badge>
  ) : (
    <Badge hasDot>Paused</Badge>
  );
};

export default WebsiteStatusBadge;
