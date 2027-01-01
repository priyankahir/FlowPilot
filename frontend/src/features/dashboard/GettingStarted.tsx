"use client";

import { Card, CardHeader } from "@/components/ui/card";
import { useSubscription } from "@/features/billing/billing.service";
import { AddWebsiteLink } from "@/features/websites/WebsiteLinks";
import { formatInterval } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

type StepProps = {
  number: number;
  title: string;
  state: "done" | "next" | "later";
  children: ReactNode;
};

const Step = ({ number, title, state, children }: StepProps) => (
  <li className="group flex gap-4 @3xl:flex-col">
    <div className="flex flex-col items-center gap-2 @3xl:flex-row">
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums",
          state === "done" &&
            "border-(--success-border) bg-(--success-bg) text-(--success-text)",
          state === "next" &&
            "border-transparent bg-(--color-primary-solid) text-(--color-primary-contrast)",
          state === "later" &&
            "border-(--border-input) text-(--text-secondary)",
        )}
      >
        {state === "done" ? <Check className="size-4" aria-hidden /> : number}
      </span>
      <span
        className="w-px flex-1 bg-(--border-default) group-last:hidden @3xl:h-px @3xl:w-auto"
        aria-hidden
      />
    </div>
    <div className="space-y-1 pb-6 group-last:pb-0 @3xl:pb-0">
      <h3 className="font-semibold">
        {title}
        {state === "done" && <span className="sr-only"> (done)</span>}
      </h3>
      <div className="text-(--text-secondary)">{children}</div>
    </div>
  </li>
);

/** Shown instead of the list while an account has no websites. */
const GettingStarted = () => {
  const { data: subscription } = useSubscription();
  const plan = subscription?.plan;

  return (
    <Card className="@container space-y-6">
      <CardHeader
        title="Get started"
        description="Three steps to your first report."
      />
      <ol className="grid @3xl:grid-cols-3 @3xl:gap-x-6">
        <Step number={1} title="Create your account" state="done">
          You can change your name and password in the settings.
        </Step>
        <Step number={2} title="Add your first website" state="next">
          <p>
            Enter its address and choose how often it is audited
            {plan &&
              `, at most every ${formatInterval(plan.minAuditIntervalMinutes)} on the ${plan.name} plan`}
            .
          </p>
          <AddWebsiteLink className="mt-4" />
        </Step>
        <Step number={3} title="Read your first report" state="later">
          The first audit starts by itself within a minute. It shows what to
          fix, with the most urgent problems first.
        </Step>
      </ol>
    </Card>
  );
};

export default GettingStarted;
