"use client";

import CardMessage from "@/components/common/CardMessage";
import PagedList from "@/components/common/PagedList";
import { Globe } from "lucide-react";
import { useState } from "react";
import { useUserWebsites } from "./admin.service";
import WebsiteTable from "./WebsiteTable";

const UserWebsites = ({ userId }: { userId: string }) => {
  const [page, setPage] = useState(1);
  return (
    <PagedList
      itemName="website"
      query={useUserWebsites(userId, page)}
      onPageChange={setPage}
      empty={
        <CardMessage icon={Globe} title="No websites" titleAs="h3">
          This user has not added a website.
        </CardMessage>
      }
    >
      {(websites) => <WebsiteTable websites={websites} />}
    </PagedList>
  );
};

export default UserWebsites;
