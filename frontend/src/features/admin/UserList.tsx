"use client";

import CardMessage from "@/components/common/CardMessage";
import LoadError from "@/components/common/LoadError";
import PageHeading from "@/components/common/PageHeading";
import Pagination from "@/components/common/Pagination";
import { Card } from "@/components/ui/card";
import { TableSkeleton } from "@/components/ui/skeleton";
import { SearchX } from "lucide-react";
import { useUsers } from "./admin.service";
import { useUserFilters } from "./useUserFilters";
import UserFilterBar from "./UserFilterBar";
import UserTable from "./UserTable";

const UserList = () => {
  const { filters, setFilters } = useUserFilters();
  const { data, error, isFetching, isPlaceholderData, refetch } =
    useUsers(filters);

  const renderUsers = () => {
    if (data && data.total > 0) {
      return (
        <div
          aria-busy={isPlaceholderData}
          className="transition-opacity aria-busy:opacity-60"
        >
          <UserTable users={data.results} />
          <Pagination
            label="Pages of users"
            page={data.page}
            totalPages={data.totalPages}
            isBusy={isPlaceholderData}
            onChange={(page) => setFilters({ page })}
          />
        </div>
      );
    }
    if (!data && !error)
      return <TableSkeleton label="Loading users" rows={8} />;
    return (
      <div className="border-t border-(--border-muted) p-(--card-padding)">
        {data ? (
          <CardMessage icon={SearchX} title="No users found">
            Try another name, plan or status.
          </CardMessage>
        ) : (
          error && (
            <LoadError
              error={error}
              onRetry={refetch}
              isRetrying={isFetching}
            />
          )
        )}
      </div>
    );
  };

  return (
    <>
      <PageHeading
        title="Users"
        description={
          <span aria-live="polite">
            {data
              ? `${data.total} ${data.total === 1 ? "account" : "accounts"}, the newest first.`
              : "Everybody with an account, the newest first."}
          </span>
        }
      />
      <Card className="overflow-hidden p-0">
        <UserFilterBar filters={filters} onChange={setFilters} />
        {renderUsers()}
      </Card>
    </>
  );
};

export default UserList;
