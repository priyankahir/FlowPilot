"use client";

import CardMessage from "@/components/common/CardMessage";
import PagedList from "@/components/common/PagedList";
import PageHeading from "@/components/common/PageHeading";
import { Card } from "@/components/ui/card";
import { Select, type SelectOption } from "@/components/ui/select";
import { SearchX } from "lucide-react";
import { useUsers } from "./admin.service";
import AddUserButton from "./AddUserButton";
import SearchField from "./SearchField";
import { useListFilters, type ListFilters } from "./useListFilters";
import UserActionsProvider from "./UserActionsProvider";
import UserGroups from "./UserGroups";
import UserTable from "./UserTable";

const FILTERS = {
  group: ["active", "deactivated", "admins"],
  plan: ["free", "pro", "business"],
  sort: ["oldest", "name"],
} as const;
type Filters = ListFilters<typeof FILTERS>;

const PLAN_OPTIONS: SelectOption<Filters["plan"]>[] = [
  { value: "", label: "Any plan" },
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
  { value: "business", label: "Business" },
];
const SORT_OPTIONS: SelectOption<Filters["sort"]>[] = [
  { value: "", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "By name" },
];

const UserList = () => {
  const { filters, setFilters } = useListFilters(FILTERS);

  return (
    <UserActionsProvider>
      <PageHeading
        title="Users"
        description="Add users and admins, change a plan or an access, and see what is used."
        action={<AddUserButton />}
      />
      <UserGroups
        selected={filters.group}
        onSelect={(group) => setFilters({ group })}
      />
      <Card className="overflow-hidden p-0">
        <div className="grid grid-cols-2 gap-3 p-(--card-padding) @2xl/main:grid-cols-[minmax(0,1fr)_10rem_10rem]">
          <div className="col-span-2 @2xl/main:col-span-1">
            <SearchField
              label="Search users"
              placeholder="Search by name or email"
              value={filters.search}
              onChange={(search) => setFilters({ search })}
            />
          </div>
          <Select
            aria-label="Plan"
            searchPlaceholder="Search plans"
            options={PLAN_OPTIONS}
            value={filters.plan}
            onChange={(plan) => setFilters({ plan })}
          />
          <Select
            aria-label="Order"
            searchPlaceholder="Search orders"
            options={SORT_OPTIONS}
            value={filters.sort}
            onChange={(sort) => setFilters({ sort })}
          />
        </div>
        <PagedList
          itemName="user"
          query={useUsers(filters)}
          onPageChange={(page) => setFilters({ page })}
          skeletonRows={8}
          empty={
            <CardMessage icon={SearchX} title="No users found">
              Try another name, plan or group.
            </CardMessage>
          }
        >
          {(users) => <UserTable users={users} />}
        </PagedList>
      </Card>
    </UserActionsProvider>
  );
};

export default UserList;
