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
  "flex h-(--control-height) cursor-pointer items-center gap-2.5 rounded-md px-2.5 transition-colors outline-none data-highlighted:bg-(--bg-float-hover) [&_svg]:size-4 [&_svg]:text-(--text-secondary)";
const SEPARATOR_CLASS = "-mx-1.5 my-1.5 h-px bg-(--border-float)";

/** Of the first and the last word: "Asha Mehta" becomes "AM". */
const getInitials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .filter((_, index, words) => index === 0 || index === words.length - 1)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();

const UserMenu = () => {
  const user = useSignedInUser();
  const logout = useLogout();

  // Leaving the page is up to CurrentUserProvider, as for any ended session.
  const signOut = () =>
    logout.mutate(undefined, {
      onError: (error) => showToast("error", getApiErrorMessage(error)),
    });

  return (
    // A modal menu would take the scrollbar of the page away while it is open.
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button
          variant="ghost"
          isLoading={logout.isPending}
          aria-label={`Account menu for ${user.name}`}
          className="px-2 data-[state=open]:bg-(--bg-muted) data-[state=open]:text-(--text-primary) lg:pr-2.5 lg:pl-1"
        >
          <span className="flex size-7 items-center justify-center rounded-full border border-(--color-primary-border) bg-(--color-primary-subtle) text-xs font-semibold text-(--text-link)">
            {getInitials(user.name)}
          </span>
          <span className="hidden max-w-40 truncate sm:block">{user.name}</span>
          <ChevronDown className="hidden size-4 sm:block" aria-hidden />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          collisionPadding={8}
          className="animate-float-in glass-panel z-50 w-60 rounded-xl p-1.5"
        >
          <DropdownMenu.Label className="px-2.5 py-2">
            <p className="font-medium wrap-anywhere">{user.name}</p>
            <p className="text-xs wrap-anywhere text-(--text-secondary-strong)">
              {user.email}
            </p>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className={SEPARATOR_CLASS} />
          <DropdownMenu.Item asChild className={ITEM_CLASS}>
            <Link href={RoutePaths.SETTINGS}>
              <Settings aria-hidden />
              Settings
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Separator className={SEPARATOR_CLASS} />
          <DropdownMenu.Item className={ITEM_CLASS} onSelect={signOut}>
            <LogOut aria-hidden />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
};

export default UserMenu;
