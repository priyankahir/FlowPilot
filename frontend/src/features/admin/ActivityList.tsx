"use client";

import CardMessage from "@/components/common/CardMessage";
import PagedList from "@/components/common/PagedList";
import { History } from "lucide-react";
import { useState } from "react";
import ActivityFeed from "./ActivityFeed";
import { useActivity } from "./admin.service";

/** Of everybody, or of one user. */
const ActivityList = ({ userId }: { userId?: string }) => {
  const [page, setPage] = useState(1);
  return (
    <PagedList
      itemName="change"
      query={useActivity({ userId, page })}
      onPageChange={setPage}
      empty={
        <CardMessage icon={History} title="Nothing recorded yet" titleAs="h3">
          Every change that an admin makes to an account is listed here.
        </CardMessage>
      }
    >
      {(entries) => (
        <div className="p-(--card-padding)">
          <ActivityFeed entries={entries} />
        </div>
      )}
    </PagedList>
  );
};

export default ActivityList;
