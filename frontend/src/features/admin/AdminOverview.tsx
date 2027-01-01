"use client";

import { Detail, DetailList } from "@/components/common/DetailList";
import KeyFigure from "@/components/common/KeyFigure";
import LoadError from "@/components/common/LoadError";
import PageColumns from "@/components/common/PageColumns";
import PageHeading from "@/components/common/PageHeading";
import { Card, CardHeader } from "@/components/ui/card";
import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";
import SystemStatusCard from "@/features/system-status/SystemStatusCard";
import { formatPrice } from "@/lib/format";
import { useStats, type Stats } from "./admin.service";
import AuditChart from "./AuditChart";
import LatestFailures from "./LatestFailures";
import PlanShares from "./PlanShares";

const KeyFigures = ({ users, plans, revenue, websites, periodDays }: Stats) => {
  const paidUsers = plans
    .filter(({ id }) => id !== "free")
    .reduce((sum, plan) => sum + plan.users, 0);

  return (
    <Card className="dark midnight-panel overflow-hidden p-0 @4xl/main:col-span-2">
      {/* Every part has a line above and before it. The outer ones are cut off by the card. */}
      <div className="-mt-px -ml-px grid grid-cols-2 *:border-t *:border-l *:border-(--border-default) *:p-(--card-padding) @4xl/main:grid-cols-4">
        <KeyFigure label="Users" value={users.total}>
          {users.new} new in {periodDays} days
        </KeyFigure>
        <KeyFigure label="Paid plans" value={paidUsers}>
          Active today
        </KeyFigure>
        <KeyFigure
          label={`Revenue in ${periodDays} days`}
          value={formatPrice(revenue.amount, revenue.currency)}
        >
          {revenue.payments} {revenue.payments === 1 ? "payment" : "payments"},
          simulated
        </KeyFigure>
        <KeyFigure label="Websites" value={websites.total}>
          {websites.active} active
        </KeyFigure>
      </div>
    </Card>
  );
};

const RightNow = ({ audits, users }: Stats) => (
  <Card className="space-y-4">
    <CardHeader title="Right now" />
    <DetailList>
      <Detail label="Audits waiting">{audits.waiting}</Detail>
      <Detail label="Audits running">{audits.running}</Detail>
      <Detail label="Deactivated users">{users.deactivated}</Detail>
    </DetailList>
  </Card>
);

const Loading = () => (
  <div role="status" aria-label="Loading statistics">
    <PageColumns>
      <Skeleton className="h-44 rounded-xl @4xl/main:col-span-2 @4xl/main:h-25" />
      <CardSkeleton className="h-84" />
      <CardSkeleton className="h-84" />
    </PageColumns>
  </div>
);

const AdminOverview = () => {
  const { data, error, isFetching, refetch } = useStats();

  return (
    <>
      <PageHeading
        title="Admin overview"
        description="How FlowPilot is used, and what needs attention."
      />
      {data ? (
        <PageColumns>
          <KeyFigures {...data} />
          <div className="min-w-0 space-y-6">
            <AuditChart days={data.audits.days} />
            <LatestFailures failures={data.audits.latestFailures} />
          </div>
          <div className="grid content-start gap-6 @2xl/main:grid-cols-2 @2xl/main:*:last:col-span-2 @4xl/main:grid-cols-1 @4xl/main:*:last:col-span-1">
            <PlanShares plans={data.plans} />
            <RightNow {...data} />
            <SystemStatusCard />
          </div>
        </PageColumns>
      ) : error ? (
        <Card>
          <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
        </Card>
      ) : (
        <Loading />
      )}
    </>
  );
};

export default AdminOverview;
