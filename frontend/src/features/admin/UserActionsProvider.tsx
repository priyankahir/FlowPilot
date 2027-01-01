"use client";

import ConfirmDialog from "@/components/common/ConfirmDialog";
import { showToast } from "@/components/feedback/showToast";
import { getApiErrorMessage } from "@/lib/apiError";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useChangeAccess, useSignOutUser } from "./admin.service";
import ChangePlanDialog from "./ChangePlanDialog";
import type { Target, UserAction } from "./userActions";

type Start = (user: Target, action: UserAction) => void;

const UserActionsContext = createContext<Start | null>(null);

/** Opens the question or the form of an action. Use only inside UserActionsProvider. */
export const useStartUserAction = (): Start => {
  const start = useContext(UserActionsContext);
  if (!start) {
    throw new Error("useStartUserAction must be used in UserActionsProvider");
  }
  return start;
};

/** Holds one dialog for a whole page, however many users it shows. */
const UserActionsProvider = ({ children }: { children: ReactNode }) => {
  const [current, setCurrent] = useState<Parameters<Start> | null>(null);
  const changeAccess = useChangeAccess();
  const signOut = useSignOutUser();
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

  return (
    <UserActionsContext
      value={(target, nextAction) => setCurrent([target, nextAction])}
    >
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
      <ChangePlanDialog
        user={action?.id === "plan" ? user : undefined}
        onClose={close}
      />
    </UserActionsContext>
  );
};

export default UserActionsProvider;
