"use client";

import CardMessage from "@/components/common/CardMessage";
import LoadError from "@/components/common/LoadError";
import PageColumns from "@/components/common/PageColumns";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RoutePaths } from "@/constants/routePaths";
import { getApiErrorCode } from "@/lib/apiError";
import { UserX } from "lucide-react";
import Link from "next/link";
import ActivityList from "./ActivityList";
import { useUser } from "./admin.service";
import UserAccessCard from "./UserAccessCard";
import UserActionsProvider from "./UserActionsProvider";
import UserHeader from "./UserHeader";
import UserPayments from "./UserPayments";
import UserSessions from "./UserSessions";
import UserWebsites from "./UserWebsites";

const TABS = [
  { id: "websites", label: "Websites", Content: UserWebsites },
  { id: "payments", label: "Payments", Content: UserPayments },
  { id: "devices", label: "Devices", Content: UserSessions },
  { id: "activity", label: "Changes by admins", Content: ActivityList },
];

const Loading = () => (
  <div role="status" aria-label="Loading user">
    <Skeleton className="mb-6 h-48 rounded-xl" />
    <PageColumns>
      <CardSkeleton className="h-96" />
      <CardSkeleton className="h-96" />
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
    <UserActionsProvider>
      <UserHeader user={user} />
      <PageColumns>
        <div className="@4xl/main:order-last">
          <UserAccessCard user={user} />
        </div>
        <Card className="h-fit min-w-0 overflow-hidden p-0">
          <Tabs defaultValue="websites">
            <TabsList aria-label="About this user">
              {TABS.map(({ id, label }) => (
                <TabsTrigger key={id} value={id}>
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
            {TABS.map(({ id, Content }) => (
              <TabsContent key={id} value={id}>
                <Content userId={userId} />
              </TabsContent>
            ))}
          </Tabs>
        </Card>
      </PageColumns>
    </UserActionsProvider>
  );
};

export default UserDetails;
