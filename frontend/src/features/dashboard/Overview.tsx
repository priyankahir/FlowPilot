"use client";

import PageColumns from "@/components/common/PageColumns";
import PageHeading from "@/components/common/PageHeading";
import TextLink from "@/components/common/TextLink";
import { RoutePaths } from "@/constants/routePaths";
import { useSignedInUser } from "@/features/auth/CurrentUserProvider";
import SystemStatusCard from "@/features/system-status/SystemStatusCard";
import { useWebsites } from "@/features/websites/websites.service";
import AccountCard from "./AccountCard";
import GettingStarted from "./GettingStarted";
import PlanSummary from "./PlanSummary";
import RecentWebsites from "./RecentWebsites";

const Overview = () => {
  const user = useSignedInUser();
  const { data: websites } = useWebsites(1);
  const isNewAccount = websites?.total === 0;

  return (
    <>
      <PageHeading
        title={`Welcome, ${user.name}`}
        description={
          isNewAccount ? (
            <>
              Your account is ready.{" "}
              <TextLink href={RoutePaths.NEW_WEBSITE}>Add a website</TextLink>{" "}
              to get its first audit.
            </>
          ) : (
            "Your plan and the latest scores of your websites."
          )
        }
      />
      <PageColumns>
        <PlanSummary className="@4xl/main:col-span-2" />
        {isNewAccount ? <GettingStarted /> : <RecentWebsites />}
        <div className="grid content-start gap-6 @2xl/main:grid-cols-2 @4xl/main:grid-cols-1">
          <AccountCard />
          <SystemStatusCard />
        </div>
      </PageColumns>
    </>
  );
};

export default Overview;
