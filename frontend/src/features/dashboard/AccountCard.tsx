"use client";

import { Detail, DetailList } from "@/components/common/DetailList";
import TextLink from "@/components/common/TextLink";
import { Card, CardHeader } from "@/components/ui/card";
import { RoutePaths } from "@/constants/routePaths";
import { useSignedInUser } from "@/features/auth/CurrentUserProvider";

const AccountCard = () => {
  const user = useSignedInUser();

  return (
    <Card className="space-y-4">
      <CardHeader
        title="Your account"
        action={
          <TextLink href={RoutePaths.SETTINGS} className="-my-2 py-2">
            Edit
          </TextLink>
        }
      />
      <DetailList>
        <Detail label="Name">{user.name}</Detail>
        <Detail label="Email">{user.email}</Detail>
        <Detail label="Role">
          <span className="capitalize">{user.role}</span>
        </Detail>
      </DetailList>
    </Card>
  );
};

export default AccountCard;
