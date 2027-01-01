"use client";

import KeyFigure from "@/components/common/KeyFigure";
import { Meter } from "@/components/ui/meter";
import { Skeleton } from "@/components/ui/skeleton";
import { useWebsiteUsage } from "./useWebsiteUsage";

const describeRoom = (total: number, limit: number): string => {
  if (total > limit) return `${total - limit} more than the plan allows`;
  if (total === limit) return "No places left";
  return `${limit - total} ${limit - total === 1 ? "place" : "places"} left`;
};

/** The websites of the account as a part of what its plan allows. */
const WebsiteUsage = () => {
  const usage = useWebsiteUsage();
  if (!usage) return <Skeleton className="h-18" />;

  const { total, limit } = usage;
  return limit === null ? (
    <KeyFigure label="Websites" value={total}>
      No limit on this plan
    </KeyFigure>
  ) : (
    <KeyFigure
      label="Websites"
      value={`${total} of ${limit}`}
      aside={describeRoom(total, limit)}
    >
      <Meter
        label="Websites used"
        value={total}
        max={limit}
        className="pt-1.5"
      />
    </KeyFigure>
  );
};

export default WebsiteUsage;
