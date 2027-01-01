"use client";

import { Button } from "@/components/ui/button";
import { Menu, MenuItem, MenuSeparator } from "@/components/ui/menu";
import { useSignedInUser } from "@/features/auth/CurrentUserProvider";
import { Ellipsis } from "lucide-react";
import { getUserActions, type Target } from "./userActions";
import { useStartUserAction } from "./UserActionsProvider";

const UserActionsMenu = ({ user }: { user: Target }) => {
  const start = useStartUserAction();
  const isSelf = useSignedInUser().id === user.id;

  const actions = getUserActions(user, isSelf);
  if (actions.length === 0) return null;

  return (
    <Menu
      trigger={
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Actions for ${user.name}`}
          className="data-[state=open]:bg-(--bg-muted)"
        >
          <Ellipsis className="size-5" aria-hidden />
        </Button>
      }
    >
      {actions.map((action) => (
        <div key={action.id}>
          {action.id === "status" && <MenuSeparator />}
          <MenuItem
            isDanger={action.isDanger}
            onSelect={() => start(user, action)}
          >
            <action.icon aria-hidden />
            {action.label}
          </MenuItem>
        </div>
      ))}
    </Menu>
  );
};

export default UserActionsMenu;
