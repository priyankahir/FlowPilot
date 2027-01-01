"use client";

import Avatar from "@/components/common/Avatar";
import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { Menu, MenuItem, MenuLabel, MenuSeparator } from "@/components/ui/menu";
import { RoutePaths } from "@/constants/routePaths";
import { useLogout, type CurrentUser } from "@/features/auth/auth.service";
import { getApiErrorMessage } from "@/lib/apiError";
import { ChevronDown, LayoutDashboard, LogOut, Settings } from "lucide-react";
import Link from "next/link";

const UserMenu = ({ user }: { user: CurrentUser }) => {
  const logout = useLogout();

  // What follows is up to whoever shows the user, as for any ended session.
  const signOut = () =>
    logout.mutate(undefined, {
      onError: (error) => showToast("error", getApiErrorMessage(error)),
    });

  return (
    <Menu
      trigger={
        <Button
          variant="ghost"
          isLoading={logout.isPending}
          aria-label={`Account menu for ${user.name}`}
          className="px-2 data-[state=open]:bg-(--bg-muted) data-[state=open]:text-(--text-primary) lg:pr-2.5 lg:pl-1"
        >
          <Avatar name={user.name} />
          <span className="hidden max-w-40 truncate sm:block">{user.name}</span>
          <ChevronDown className="hidden size-4 sm:block" aria-hidden />
        </Button>
      }
    >
      <MenuLabel>
        <p className="font-medium wrap-anywhere">{user.name}</p>
        <p className="text-xs wrap-anywhere text-(--text-secondary-strong)">
          {user.email}
        </p>
      </MenuLabel>
      <MenuSeparator />
      <MenuItem asChild>
        <Link href={RoutePaths.DASHBOARD}>
          <LayoutDashboard aria-hidden />
          Dashboard
        </Link>
      </MenuItem>
      <MenuItem asChild>
        <Link href={RoutePaths.SETTINGS}>
          <Settings aria-hidden />
          Settings
        </Link>
      </MenuItem>
      <MenuSeparator />
      <MenuItem onSelect={signOut}>
        <LogOut aria-hidden />
        Sign out
      </MenuItem>
    </Menu>
  );
};

export default UserMenu;
