"use client";

import ConfirmDialog from "@/components/common/ConfirmDialog";
import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useSignedInUser } from "@/features/auth/CurrentUserProvider";
import { getApiErrorMessage } from "@/lib/apiError";
import { useState } from "react";
import { useChangeAccess, type AdminUserDetails } from "./admin.service";

type Action = {
  label: string;
  question: string;
  explanation: string;
  done: string;
  change: Parameters<ReturnType<typeof useChangeAccess>["mutate"]>[0];
};

const getStatusAction = ({ name, isActive }: AdminUserDetails): Action =>
  isActive
    ? {
        label: "Deactivate account",
        question: `Deactivate ${name}?`,
        explanation:
          "They are signed out everywhere and cannot sign in. Their scheduled audits stop. Nothing is deleted, and you can activate the account again.",
        done: "Account deactivated",
        change: { isActive: false },
      }
    : {
        label: "Activate account",
        question: `Activate ${name}?`,
        explanation:
          "They can sign in again, and their scheduled audits continue.",
        done: "Account activated",
        change: { isActive: true },
      };

const getRoleAction = ({ name, role }: AdminUserDetails): Action =>
  role === "admin"
    ? {
        label: "Remove admin role",
        question: `Remove the admin role of ${name}?`,
        explanation: "They lose access to the admin area at once.",
        done: "Admin role removed",
        change: { role: "user" },
      }
    : {
        label: "Make admin",
        question: `Make ${name} an admin?`,
        explanation:
          "They can see all users with their websites and payments, and change the access of everybody else.",
        done: "Admin role given",
        change: { role: "admin" },
      };

const UserAccessCard = ({ user }: { user: AdminUserDetails }) => {
  const { id: ownId } = useSignedInUser();
  const changeAccess = useChangeAccess(user.id);
  // The action stays while the dialog closes, which would be empty otherwise.
  const [action, setAction] = useState<Action | null>(null);
  const [isAsking, setIsAsking] = useState(false);

  if (user.id === ownId) {
    return (
      <Card>
        <CardHeader
          title="Access"
          description="This is your own account. Only another admin can change its access."
        />
      </Card>
    );
  }

  const confirm = () => {
    if (!action) return;
    changeAccess.mutate(action.change, {
      onSuccess: () => showToast("success", action.done),
      onError: (error) => showToast("error", getApiErrorMessage(error)),
      onSettled: () => setIsAsking(false),
    });
  };

  const ask = (next: Action) => {
    setAction(next);
    setIsAsking(true);
  };

  const statusAction = getStatusAction(user);
  const roleAction = getRoleAction(user);
  return (
    <Card className="space-y-4">
      <CardHeader title="Access" description="Changes apply at once." />
      <div className="flex flex-wrap gap-2">
        <Button
          variant={user.isActive ? "dangerOutline" : "outline"}
          onClick={() => ask(statusAction)}
        >
          {statusAction.label}
        </Button>
        <Button variant="outline" onClick={() => ask(roleAction)}>
          {roleAction.label}
        </Button>
      </div>
      <ConfirmDialog
        isOpen={isAsking}
        onClose={() => setIsAsking(false)}
        onConfirm={confirm}
        isBusy={changeAccess.isPending}
        title={action?.question ?? ""}
        confirmLabel={action?.label ?? ""}
      >
        {action?.explanation}
      </ConfirmDialog>
    </Card>
  );
};

export default UserAccessCard;
