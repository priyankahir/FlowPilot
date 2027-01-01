"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  ShieldCheck,
  UserCheck,
  Users,
  UserX,
  type LucideIcon,
} from "lucide-react";
import { useStats, type Stats } from "./admin.service";

export type UserGroup = "" | "active" | "deactivated" | "admins";

const GROUPS: {
  id: UserGroup;
  label: string;
  icon: LucideIcon;
  count: keyof Stats["users"];
}[] = [
  { id: "", label: "All users", icon: Users, count: "total" },
  { id: "active", label: "Active", icon: UserCheck, count: "active" },
  {
    id: "deactivated",
    label: "Deactivated",
    icon: UserX,
    count: "deactivated",
  },
  { id: "admins", label: "Admins", icon: ShieldCheck, count: "admins" },
];

type UserGroupsProps = {
  selected: UserGroup;
  onSelect: (group: UserGroup) => void;
};

/** How many there are of each, and a filter at the same time. */
const UserGroups = ({ selected, onSelect }: UserGroupsProps) => {
  const { data } = useStats();
  return (
    <div
      role="group"
      aria-label="Show only"
      className="mb-6 grid grid-cols-2 gap-3 @3xl/main:grid-cols-4 @3xl/main:gap-4"
    >
      {GROUPS.map(({ id, label, icon: Icon, count }) => {
        const isSelected = id === selected;
        return (
          <button
            key={label}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(id)}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-xl border bg-(--bg-surface) p-3 text-left shadow-(--shadow-card) transition-colors sm:p-4",
              isSelected
                ? "border-(--color-primary) ring-1 ring-(--color-primary)"
                : "border-(--border-default) hover:border-(--text-muted)",
            )}
          >
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg @max-md/main:hidden",
                isSelected
                  ? "bg-(--color-primary-subtle) text-(--text-link)"
                  : "bg-(--bg-muted) text-(--text-secondary-strong)",
              )}
            >
              <Icon className="size-4.5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium text-(--text-secondary)">
                {label}
              </span>
              {data ? (
                <span className="block text-lg font-semibold tabular-nums">
                  {data.users[count]}
                </span>
              ) : (
                <Skeleton className="my-1 h-5 w-10" />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default UserGroups;
