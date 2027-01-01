"use client";

import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { optionClass, RadioCard } from "@/components/ui/radio-card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  usePlans,
  type Plan,
  type PlanId,
} from "@/features/billing/billing.service";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatInterval } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useState, type FormEvent } from "react";
import { useChangePlan } from "./admin.service";
import type { Target } from "./userActions";
import { getPlanName } from "./UserBadges";

const describePlan = ({
  maxWebsites,
  minAuditIntervalMinutes,
  hasAiRecommendations,
}: Plan): string =>
  [
    maxWebsites === null
      ? "Unlimited websites"
      : `${maxWebsites} ${maxWebsites === 1 ? "website" : "websites"}`,
    `audits every ${formatInterval(minAuditIntervalMinutes)}`,
    ...(hasAiRecommendations ? ["AI"] : []),
  ].join(", ");

const DURATIONS = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "1 year" },
];
const DEFAULT_DAYS = 30;

type ChangePlanFormProps = { user: Target; onClose: () => void };

const ChangePlanForm = ({ user, onClose }: ChangePlanFormProps) => {
  const [plan, setPlan] = useState<PlanId>(user.planId ?? "free");
  const [days, setDays] = useState(DEFAULT_DAYS);
  const { data } = usePlans();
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
    <form onSubmit={submit} className="space-y-5">
      <fieldset>
        <legend className="mb-2 font-medium">Plan</legend>
        <div className="space-y-2">
          {!data && <Skeleton className="h-50" />}
          {data?.plans.map((option) => (
            <RadioCard
              key={option.id}
              name="plan"
              value={option.id}
              label={option.name}
              text={describePlan(option)}
              checked={plan === option.id}
              onChange={() => setPlan(option.id)}
            />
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
                  optionClass,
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
        <Button
          variant="outline"
          disabled={changePlan.isPending}
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button type="submit" isLoading={changePlan.isPending}>
          Save plan
        </Button>
      </div>
    </form>
  );
};

export default ChangePlanForm;
