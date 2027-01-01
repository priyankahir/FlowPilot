import { Card } from "@/components/ui/card";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";
import { PlanLinkSkeleton } from "./PlanLink";
import ShellFrame from "./ShellFrame";

const AccountSkeleton = () => (
  <div className="flex items-center gap-2 px-2 lg:pr-2.5 lg:pl-1">
    <Skeleton className="size-7 rounded-full" />
    <Skeleton className="hidden h-4 w-28 sm:block" />
  </div>
);

/** The navigation already works while the account is loading. */
const DashboardSkeleton = () => (
  <ShellFrame plan={<PlanLinkSkeleton />} account={<AccountSkeleton />}>
    <div className="mb-6 flex h-16 flex-col justify-between py-1 sm:h-14">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-4 w-96 max-w-full" />
    </div>
    <Card className="overflow-hidden p-0">
      <div className="flex h-18 items-center px-(--card-padding)">
        <Skeleton className="h-5 w-40" />
      </div>
      <TableSkeleton label="Loading" rows={7} />
    </Card>
  </ShellFrame>
);

export default DashboardSkeleton;
