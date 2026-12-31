"use client";

import PageHeading from "@/components/common/PageHeading";
import TextLink from "@/components/common/TextLink";
import { Card } from "@/components/ui/card";
import { RoutePaths } from "@/constants/routePaths";
import { useSignedInUser } from "@/features/auth/CurrentUserProvider";
import SystemStatusCard from "@/features/system-status/SystemStatusCard";

const Overview = () => {
  const user = useSignedInUser();

  return (
    <>
      <PageHeading
        title={`Welcome, ${user.name}`}
        description={
          <>
            Your account is ready. Audits are not available yet, but you can{" "}
            <TextLink href={RoutePaths.WEBSITES}>add your websites</TextLink>.
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex h-8 items-center justify-between gap-4">
            <h2 className="font-semibold">Your account</h2>
            <TextLink href={RoutePaths.SETTINGS} className="text-sm">
              Edit
            </TextLink>
          </div>
          <dl className="mt-2 divide-y divide-(--border-muted) text-sm">
            <div className="flex justify-between gap-4 py-3.5">
              <dt className="text-(--text-secondary)">Email</dt>
              <dd className="min-w-0 font-medium break-all">{user.email}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3.5">
              <dt className="text-(--text-secondary)">Role</dt>
              <dd className="font-medium capitalize">{user.role}</dd>
            </div>
          </dl>
        </Card>
        <SystemStatusCard />
      </div>
    </>
  );
};

export default Overview;
