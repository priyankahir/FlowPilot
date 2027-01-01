"use client";

import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import type { PlanId } from "@/features/billing/billing.service";
import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";
import { Dialog } from "radix-ui";
import { useState, type FormEvent } from "react";
import { useChangePlan } from "./admin.service";
import type { Target } from "./userActions";
import { getPlanName } from "./UserBadges";

const PLANS: { id: PlanId; text: string }[] = [
  { id: "free", text: "1 website, one audit a day" },
  { id: "pro", text: "10 websites, hourly audits and AI" },
  { id: "business", text: "No limit, audits every 15 minutes and AI" },
];
const DURATIONS = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "1 year" },
];
const DEFAULT_DAYS = 30;

const OPTION_CLASS =
  "cursor-pointer rounded-lg border border-(--border-input) bg-(--bg-input) transition-colors hover:border-(--text-muted) has-checked:border-(--color-primary) has-checked:bg-(--color-primary-subtle) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--focus-ring)";

type PlanFormProps = { user: Target; onClose: () => void };

const PlanForm = ({ user, onClose }: PlanFormProps) => {
  const [plan, setPlan] = useState(user.planId);
  const [days, setDays] = useState(DEFAULT_DAYS);
  const changePlan = useChangePlan();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    changePlan.mutate(
      { userId: user.id, ...(plan === "free" ? { plan } : { plan, days }) },
      {
        onSuccess: () => {
          showToast("success", `${user.name} is on ${getPlanName(plan)} now`);
          onClose();
        },
        onError: (error) => showToast("error", getApiErrorMessage(error)),
      },
    );
  };

  return (
    <form onSubmit={submit} className="mt-5 space-y-5">
      <fieldset>
        <legend className="mb-2 font-medium">Plan</legend>
        <div className="space-y-2">
          {PLANS.map(({ id, text }) => (
            <label
              key={id}
              className={cn(
                OPTION_CLASS,
                "flex items-center gap-3 px-3.5 py-2.5",
              )}
            >
              <input
                type="radio"
                name="plan"
                value={id}
                checked={plan === id}
                onChange={() => setPlan(id)}
                className="size-4 shrink-0 accent-(--color-primary) outline-none"
              />
              <span>
                <span className="block font-medium">{getPlanName(id)}</span>
                <span className="block text-xs text-(--text-secondary-strong)">
                  {text}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {plan === "free" ? (
        <p className="text-(--text-secondary-strong)">
          A paid plan ends at once, without a refund. Websites over the limit
          are paused, not deleted.
        </p>
      ) : (
        <fieldset>
          <legend className="mb-2 font-medium">How long, from today</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {DURATIONS.map((duration) => (
              <label
                key={duration.days}
                className={cn(
                  OPTION_CLASS,
                  "flex h-(--control-height) items-center justify-center font-medium",
                )}
              >
                <input
                  type="radio"
                  name="days"
                  value={duration.days}
                  checked={days === duration.days}
                  onChange={() => setDays(duration.days)}
                  className="sr-only"
                />
                {duration.label}
              </label>
            ))}
          </div>
          <p className="mt-3 text-(--text-secondary-strong)">
            The user pays nothing. These days replace those of the current plan.
          </p>
        </fieldset>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Dialog.Close asChild>
          <Button variant="outline" disabled={changePlan.isPending}>
            Cancel
          </Button>
        </Dialog.Close>
        <Button type="submit" isLoading={changePlan.isPending}>
          Save plan
        </Button>
      </div>
    </form>
  );
};

type ChangePlanDialogProps = {
  /** Open while there is one. */
  user?: Target;
  onClose: () => void;
};

const ChangePlanDialog = ({ user, onClose }: ChangePlanDialogProps) => {
  // Keeps the content while the dialog fades out.
  const [shown, setShown] = useState(user);
  if (user && shown !== user) setShown(user);

  return (
    <Dialog.Root
      open={user !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="animate-fade-in fixed inset-0 z-40 bg-(--bg-overlay)" />
        <Dialog.Content
          aria-describedby={undefined}
          className="animate-dialog-in glass-panel fixed inset-0 z-50 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[min(30rem,calc(100vw-2rem))] overflow-y-auto rounded-xl p-5 focus:outline-none sm:p-6"
        >
          <Dialog.Title className="text-lg font-semibold wrap-anywhere">
            Change the plan of {shown?.name}
          </Dialog.Title>
          {shown && <PlanForm key={shown.id} user={shown} onClose={onClose} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default ChangePlanDialog;
