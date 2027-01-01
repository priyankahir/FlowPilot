import { Skeleton } from "@/components/ui/skeleton";
import PageSkeleton from "./PageSkeleton";
import { PlanLinkSkeleton } from "./PlanLink";
import ShellFrame from "./ShellFrame";

const AccountSkeleton = () => (
  <div className="flex items-center gap-2 px-2 lg:pr-2.5 lg:pl-1">
    <Skeleton className="size-7 rounded-full" />
    <Skeleton className="hidden h-4 w-28 sm:block" />
  </div>
);

const DashboardSkeleton = () => (
  <ShellFrame plan={<PlanLinkSkeleton />} account={<AccountSkeleton />}>
    <PageSkeleton />
  </ShellFrame>
);

export default DashboardSkeleton;
