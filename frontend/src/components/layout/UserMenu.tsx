"use client";

import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { RoutePaths } from "@/constants/routePaths";
import { useLogout } from "@/features/auth/auth.service";
import { useSignedInUser } from "@/features/auth/CurrentUserProvider";
import { getApiErrorMessage } from "@/lib/apiError";
import { ChevronDown, LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";

const ITEM_CLASS =
  "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm outline-none data-highlighted:bg-(--bg-surface-hover)";

const UserMenu = () => {
  const user = useSignedInUser();
  const logout = useLogout();

  // Leaving the page is up to CurrentUserProvider, as for any ended session.
  const signOut = () =>
    logout.mutate(undefined, {
      onError: (error) => showToast("error", getApiErrorMessage(error)),
    });

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          variant="outline"
          rightIcon={ChevronDown}
          isLoading={logout.isPending}
          aria-label={`Account menu for ${user.name}`}
        >
          <span className="max-w-24 truncate sm:max-w-40">{user.name}</span>
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-64 rounded-xl border border-(--border-default) bg-(--bg-surface) p-1.5 text-(--text-primary) shadow-lg"
        >
          <DropdownMenu.Label className="px-2.5 py-2">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-(--text-secondary)">
              {user.email}
            </p>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-(--border-muted)" />
          <DropdownMenu.Item asChild className={ITEM_CLASS}>
            <Link href={RoutePaths.SETTINGS}>
              <Settings className="size-4" aria-hidden />
              Settings
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item className={ITEM_CLASS} onSelect={signOut}>
            <LogOut className="size-4" aria-hidden />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
};

export default UserMenu;
