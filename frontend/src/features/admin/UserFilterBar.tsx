"use client";

import { Input } from "@/components/ui/input";
import { Select, type SelectOption } from "@/components/ui/select";
import { useEffect, useEffectEvent, useState } from "react";
import type { UserFilters } from "./admin.service";

const TYPING_PAUSE_MS = 300;

const PLAN_OPTIONS: SelectOption<UserFilters["plan"]>[] = [
  { value: "", label: "Any plan" },
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
  { value: "business", label: "Business" },
];
const STATUS_OPTIONS: SelectOption<UserFilters["status"]>[] = [
  { value: "", label: "Any status" },
  { value: "active", label: "Active" },
  { value: "deactivated", label: "Deactivated" },
];

type UserFilterBarProps = {
  filters: UserFilters;
  onChange: (changes: Partial<UserFilters>) => void;
};

const UserFilterBar = ({ filters, onChange }: UserFilterBarProps) => {
  const [search, setSearch] = useState(filters.search);

  const applySearch = useEffectEvent(() => {
    const value = search.trim();
    if (value !== filters.search) onChange({ search: value });
  });
  useEffect(() => {
    const timer = setTimeout(applySearch, TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="grid grid-cols-2 gap-3 p-(--card-padding) @2xl/main:grid-cols-[minmax(0,1fr)_11rem_11rem]">
      <div className="col-span-2 @2xl/main:col-span-1">
        <Input
          type="search"
          aria-label="Search users"
          placeholder="Search by name or email"
          maxLength={100}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <Select
        aria-label="Plan"
        searchPlaceholder="Search plans"
        options={PLAN_OPTIONS}
        value={filters.plan}
        onChange={(plan) => onChange({ plan })}
      />
      <Select
        aria-label="Account status"
        searchPlaceholder="Search statuses"
        options={STATUS_OPTIONS}
        value={filters.status}
        onChange={(status) => onChange({ status })}
      />
    </div>
  );
};

export default UserFilterBar;
