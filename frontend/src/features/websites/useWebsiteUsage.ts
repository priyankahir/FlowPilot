import { useSubscription } from "@/features/billing/billing.service";
import { useWebsites } from "./websites.service";

export const useWebsiteUsage = () => {
  const { data: websites } = useWebsites(1);
  const { data: subscription } = useSubscription();
  if (!websites || !subscription) return undefined;

  const { total } = websites;
  const { name: planName, maxWebsites: limit } = subscription.plan;
  return {
    total,
    limit,
    planName,
    isFull: limit !== null && total >= limit,
  };
};
