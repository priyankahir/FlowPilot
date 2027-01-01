"use client";

import LoadError from "@/components/common/LoadError";
import PageColumns from "@/components/common/PageColumns";
import PageHeading from "@/components/common/PageHeading";
import { Card } from "@/components/ui/card";
import { CardSkeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/format";
import { CreditCard, IndianRupee, ScanSearch, UserPlus } from "lucide-react";
import { useStats, type Stats } from "./admin.service";
import AuditChart from "./AuditChart";
import CurrentWork from "./CurrentWork";
import GrowthCard from "./GrowthCard";
import LatestFailures from "./LatestFailures";
import NewestUsers from "./NewestUsers";
import PlanShares from "./PlanShares";
import RecentActivity from "./RecentActivity";
import StatCard from "./StatCard";

const STATS_GRID =
  "mb-6 grid gap-4 @xl/main:grid-cols-2 @4xl/main:gap-6 @5xl/main:grid-cols-4";

const getPercent = (part: number, total: number): number =>
  total === 0 ? 0 : Math.round((part / total) * 100);

const KeyStats = ({
  users,
  plans,
  currency,
  days,
  current,
  previous,
}: Stats) => {
  const paidUsers = plans
    .filter(({ id }) => id !== "free")
    .reduce((sum, plan) => sum + plan.users, 0);
  const customers = users.total - users.admins;
  const paidShare = getPercent(paidUsers, customers);
  const audits = current.completed + current.failed;

  return (
    <div className={STATS_GRID}>
      <StatCard
        icon={IndianRupee}
        label="Revenue"
        value={formatPrice(current.revenue, currency)}
        change={{ now: current.revenue, before: previous.revenue }}
        note={`${current.payments} simulated payments`}
        trend={days.map(({ revenue }) => revenue)}
      />
      <StatCard
        icon={UserPlus}
        label="New users"
        value={String(current.newUsers)}
        change={{ now: current.newUsers, before: previous.newUsers }}
        note={`${users.total} accounts in total`}
        trend={days.map(({ newUsers }) => newUsers)}
      />
      <StatCard
        icon={ScanSearch}
        label="Audits"
        value={String(audits)}
        change={{
          now: audits,
          before: previous.completed + previous.failed,
        }}
        note={`${getPercent(current.completed, audits)}% completed`}
        trend={days.map(({ completed, failed }) => completed + failed)}
      />
      <StatCard
        icon={CreditCard}
        label="On a paid plan"
        value={String(paidUsers)}
        note="Active today"
      >
        <div className="flex justify-between text-xs text-(--text-secondary)">
          <span>Share of all customers</span>
          <span className="font-medium text-(--text-primary) tabular-nums">
            {paidShare}%
          </span>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-(--bg-muted)"
          aria-hidden
        >
          <div
            className="h-full rounded-full bg-(--chart-fill)"
            style={{ width: `${paidShare}%` }}
          />
        </div>
      </StatCard>
    </div>
  );
};

const Loading = () => (
  <div role="status" aria-label="Loading statistics">
    <div className={STATS_GRID}>
      {Array.from({ length: 4 }, (_, index) => (
        <CardSkeleton key={index} lines={3} className="h-42" />
      ))}
    </div>
    <PageColumns>
      <CardSkeleton className="h-88" />
      <CardSkeleton className="h-88" />
    </PageColumns>
  </div>
);

const AdminOverview = () => {
  const { data, error, isFetching, refetch } = useStats();

  const renderStats = () => {
    if (!data) {
      return error ? (
        <Card>
          <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
        </Card>
      ) : (
        <Loading />
      );
    }
    return (
      <>
        <KeyStats {...data} />
        <PageColumns>
          <div className="min-w-0 space-y-6">
            <GrowthCard days={data.days} currency={data.currency} />
            <AuditChart days={data.days} />
            <LatestFailures />
          </div>
          <div className="grid content-start gap-6 @2xl/main:grid-cols-2 @4xl/main:grid-cols-1">
            <PlanShares plans={data.plans} />
            <CurrentWork {...data} />
            <NewestUsers />
            <RecentActivity />
          </div>
        </PageColumns>
      </>
    );
  };

  return (
    <>
      <PageHeading
        title="Admin overview"
        description="The last 30 days of FlowPilot, compared with the 30 days before."
      />
      {renderStats()}
    </>
  );
};

export default AdminOverview;
