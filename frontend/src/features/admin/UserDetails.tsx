"use client";

import CardMessage from "@/components/common/CardMessage";
import { Detail, DetailList } from "@/components/common/DetailList";
import LoadError from "@/components/common/LoadError";
import PageColumns from "@/components/common/PageColumns";
import PageHeading from "@/components/common/PageHeading";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import { getApiErrorCode } from "@/lib/apiError";
import { formatDate, formatPrice } from "@/lib/format";
import { UserX } from "lucide-react";
import Link from "next/link";
import { useUser, type AdminUserDetails } from "./admin.service";
import UserAccessCard from "./UserAccessCard";
import { AccountStatusBadge, PlanName } from "./UserBadges";
import UserPayments from "./UserPayments";
import UserWebsites from "./UserWebsites";

const Loading = () => (
  <div role="status" aria-label="Loading user">
    <div className="mb-6 flex h-16 flex-col justify-between sm:h-14">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-5 w-72" />
    </div>
    <PageColumns>
      <CardSkeleton className="h-80" />
      <CardSkeleton className="h-80" />
    </PageColumns>
  </div>
);

const NotFound = () => (
  <Card>
    <CardMessage
      icon={UserX}
      title="User not found"
      titleAs="h1"
      action={
        <Link
          href={RoutePaths.ADMIN_USERS}
          className={buttonVariants({ variant: "outline" })}
        >
          Back to users
        </Link>
      }
    >
      There is no account at this address.
    </CardMessage>
  </Card>
);

const AccountCard = ({ user }: { user: AdminUserDetails }) => (
  <Card className="space-y-4">
    <CardHeader
      title="Account"
      action={<AccountStatusBadge isActive={user.isActive} />}
    />
    <DetailList>
      <Detail label="Role">
        <span className="capitalize">{user.role}</span>
      </Detail>
      <Detail label="Plan">
        <PlanName planId={user.planId} />
      </Detail>
      {user.currentPeriodEnd && (
        <Detail label="Paid until">{formatDate(user.currentPeriodEnd)}</Detail>
      )}
      <Detail label="Paid in total">
        {formatPrice(user.paid.amount, user.paid.currency)}
      </Detail>
      <Detail label="Websites">{user.websiteCount}</Detail>
      <Detail label="Joined">{formatDate(user.createdAt)}</Detail>
    </DetailList>
  </Card>
);

const UserDetails = ({ userId }: { userId: string }) => {
  const { data: user, error, isFetching, refetch } = useUser(userId);

  if (getApiErrorCode(error) === "NOT_FOUND") return <NotFound />;
  if (!user) {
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
      <PageHeading title={user.name} description={user.email} />
      <PageColumns>
        <div className="grid content-start gap-6 @2xl/main:grid-cols-2 @4xl/main:order-last @4xl/main:grid-cols-1">
          <AccountCard user={user} />
          <UserAccessCard user={user} />
        </div>
        <div className="min-w-0 space-y-6">
          <UserWebsites userId={userId} />
          <UserPayments userId={userId} />
        </div>
      </PageColumns>
    </>
  );
};

export default UserDetails;
