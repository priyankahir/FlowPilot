"use client";

import AppDialog from "@/components/common/AppDialog";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { showToast } from "@/components/feedback/showToast";
import { getApiErrorMessage } from "@/lib/apiError";
import { createContext, useContext, useState, type ReactNode } from "react";
import {
  useChangeAccess,
  useRenewInvitation,
  useSignOutUser,
  type Invitation,
} from "./admin.service";
import ChangePlanForm from "./ChangePlanForm";
import InvitationLink from "./InvitationLink";
import type { Target, UserAction } from "./userActions";

type Start = (user: Target, action: UserAction) => void;

const UserActionsContext = createContext<Start | null>(null);

export const useStartUserAction = (): Start => {
  const start = useContext(UserActionsContext);
  if (!start) {
    throw new Error("useStartUserAction must be used in UserActionsProvider");
  }
  return start;
};

const UserActionsProvider = ({ children }: { children: ReactNode }) => {
  const [current, setCurrent] = useState<Parameters<Start> | null>(null);
  const changeAccess = useChangeAccess();
  const signOut = useSignOutUser();
  const renewInvitation = useRenewInvitation();
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const close = () => setCurrent(null);

  const [user, action] = current ?? [];
  const question = action?.question;

  const confirm = () => {
    if (!user || !question) return;
    const callbacks = {
      onSuccess: () => showToast("success", question.done),
      onError: (error: Error) => showToast("error", getApiErrorMessage(error)),
      onSettled: close,
    };
    if (action.change) {
      changeAccess.mutate({ userId: user.id, ...action.change }, callbacks);
    } else {
      signOut.mutate(user.id, callbacks);
    }
  };

  const start: Start = (target, nextAction) => {
    if (nextAction.id !== "invite") {
      setCurrent([target, nextAction]);
      return;
    }
    renewInvitation.mutate(target.id, {
      onSuccess: setInvitation,
      onError: (error) => showToast("error", getApiErrorMessage(error)),
    });
  };

  return (
    <UserActionsContext value={start}>
      {children}
      <ConfirmDialog
        isOpen={question !== undefined}
        onClose={close}
        onConfirm={confirm}
        isBusy={changeAccess.isPending || signOut.isPending}
        title={question?.title ?? ""}
        confirmLabel={action?.label ?? ""}
        isHarmless={question?.isHarmless}
      >
        {question?.explanation}
      </ConfirmDialog>
      <AppDialog
        isOpen={action?.id === "plan"}
        onClose={close}
        title={`Change the plan of ${user?.name}`}
      >
        {user && <ChangePlanForm user={user} onClose={close} />}
      </AppDialog>
      <AppDialog
        isOpen={invitation !== null}
        onClose={() => setInvitation(null)}
        title="New invitation link"
      >
        {invitation && (
          <InvitationLink
            invitation={invitation}
            onClose={() => setInvitation(null)}
          />
        )}
      </AppDialog>
    </UserActionsContext>
  );
};

export default UserActionsProvider;
