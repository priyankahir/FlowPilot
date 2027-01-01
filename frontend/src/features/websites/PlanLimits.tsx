import { Detail, DetailList } from "@/components/common/DetailList";
import TextLink from "@/components/common/TextLink";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardSplit } from "@/components/ui/card";
import { RoutePaths } from "@/constants/routePaths";
import type { Plan } from "@/features/billing/billing.service";
import { formatInterval } from "@/lib/format";
import { useWebsiteUsage } from "./useWebsiteUsage";
import WebsiteUsage from "./WebsiteUsage";

/** What the plan still allows, next to the form that uses it. */
const PlanLimits = ({ plan }: { plan: Plan }) => {
  const usage = useWebsiteUsage();

  return (
    <Card className="space-y-4">
      <CardHeader
        title="Your plan"
        action={<Badge variant="primary">{plan.name}</Badge>}
      />
      <CardSplit>
        <div className="space-y-4">
          <WebsiteUsage />
          {usage?.isFull && (
            <p>
              <TextLink href={RoutePaths.BILLING}>Upgrade to add more</TextLink>
            </p>
          )}
          <DetailList>
            <Detail label="Shortest audit interval">
              Every {formatInterval(plan.minAuditIntervalMinutes)}
            </Detail>
          </DetailList>
        </div>
        <div>
          <h3 className="font-medium">What happens next</h3>
          <p className="mt-1 text-(--text-secondary)">
            The first audit starts by itself within a minute. Its report shows
            the scores, the problems and how to fix them.
          </p>
        </div>
      </CardSplit>
    </Card>
  );
};

export default PlanLimits;
