import { Skeleton } from "@/components/ui/skeleton";

/** Same outline as DashboardShell, so nothing moves when the account has loaded. */
const DashboardSkeleton = () => (
  <div className="min-h-dvh lg:pl-64" role="status" aria-label="Loading">
    <div className="fixed inset-y-0 left-0 hidden w-64 space-y-6 border-r border-(--border-muted) bg-(--bg-page) p-4 lg:block">
      <Skeleton className="h-10 w-36" />
      <Skeleton className="h-10" />
      <Skeleton className="h-10" />
    </div>
    <div className="flex h-16 items-center justify-end border-b border-(--border-muted) bg-(--bg-page) px-4 lg:px-8">
      <Skeleton className="h-10 w-40" />
    </div>
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 lg:px-8">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-48" />
    </div>
  </div>
);

export default DashboardSkeleton;
