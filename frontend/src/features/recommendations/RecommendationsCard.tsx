"use client";

import LoadError from "@/components/common/LoadError";
import { showToast } from "@/components/feedback/showToast";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import type { Report } from "@/features/audits/audits.service";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDateTime } from "@/lib/format";
import { LoaderCircle, RefreshCw, Sparkles } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import RecommendationPlan from "./RecommendationPlan";
import {
  isInProgress,
  useRecommendations,
  useRequestRecommendations,
  type Recommendations,
} from "./recommendations.service";

const TITLE = (
  <span className="flex items-center gap-2">
    <Sparkles className="size-4 text-(--color-accent)" aria-hidden />
    AI recommendations
  </span>
);

const RequestButton = ({
  auditId,
  children,
}: {
  auditId: string;
  children: string;
}) => {
  const request = useRequestRecommendations(auditId);
  return (
    <Button
      variant="outline"
      size="sm"
      leftIcon={children === "Try again" ? RefreshCw : Sparkles}
      isLoading={request.isPending}
      onClick={() =>
        request.mutate(undefined, {
          onError: (error) => showToast("error", getApiErrorMessage(error)),
        })
      }
    >
      {children}
    </Button>
  );
};

/** The card while there is nothing to read: one sentence and at most one action. */
const Message = ({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) => (
  <Card>
    <CardHeader title={TITLE} description={children} action={action} />
  </Card>
);

const InProgress = ({ retryAt, failureReason }: Recommendations) => (
  <Card>
    <div role="status">
      <CardHeader
        title={TITLE}
        description={
          retryAt
            ? `${failureReason} The next attempt starts at ${formatDateTime(retryAt)}.`
            : "The AI reads the report and the texts of your pages, and writes a plan. This takes a few seconds."
        }
        action={
          <LoaderCircle
            className="size-5 animate-spin text-(--color-primary)"
            aria-hidden
          />
        }
      />
    </div>
    {!retryAt && (
      <div className="mt-5 space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    )}
  </Card>
);

type RecommendationsCardProps = { auditId: string; report: Report };

/** For a report with problems. Without any there is nothing to recommend. */
const RecommendationsCard = ({ auditId, report }: RecommendationsCardProps) => {
  const { data, error, isFetching, refetch } = useRecommendations(auditId);

  if (!data) {
    return error ? (
      <Card>
        <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
      </Card>
    ) : (
      <CardSkeleton lines={1} className="h-24" />
    );
  }
  if (data.items.length > 0) {
    return (
      <RecommendationPlan
        auditId={auditId}
        report={report}
        title={TITLE}
        data={data}
        retryButton={<RequestButton auditId={auditId}>Try again</RequestButton>}
      />
    );
  }
  if (isInProgress(data)) return <InProgress {...data} />;
  if (data.availability === "not_configured") return null;
  if (data.availability === "not_in_plan") {
    return (
      <Message
        action={
          <Link
            href={RoutePaths.BILLING}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Compare plans
          </Link>
        }
      >
        On a higher plan, an AI writes a plan for this website: what to do
        first, what it does for your score, and finished texts for your pages.
      </Message>
    );
  }
  return data.status === "failed" ? (
    <Message
      action={<RequestButton auditId={auditId}>Try again</RequestButton>}
    >
      They could not be written. {data.failureReason}
    </Message>
  ) : (
    <Message
      action={<RequestButton auditId={auditId}>Write them</RequestButton>}
    >
      A plan for this website: what to do first, what it does for your score,
      and finished texts for your pages.
    </Message>
  );
};

export default RecommendationsCard;
