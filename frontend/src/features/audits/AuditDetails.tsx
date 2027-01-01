"use client";

import CardMessage from "@/components/common/CardMessage";
import LoadError from "@/components/common/LoadError";
import PageColumns from "@/components/common/PageColumns";
import PageHeading from "@/components/common/PageHeading";
import TextLink from "@/components/common/TextLink";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { getWebsitePath, RoutePaths } from "@/constants/routePaths";
import AskButton from "@/features/assistant/AskButton";
import AssistantProvider from "@/features/assistant/AssistantProvider";
import RecommendationsCard from "@/features/recommendations/RecommendationsCard";
import { getApiErrorCode } from "@/lib/apiError";
import { formatDateTime } from "@/lib/format";
import { CircleAlert, LoaderCircle, SearchX } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import AuditedPages from "./AuditedPages";
import {
  useAudit,
  type AuditDetails as Details,
  type Report,
} from "./audits.service";
import CheckList from "./CheckList";
import { groupIssues } from "./groupIssues";
import IssueList from "./IssueList";
import ScoreOverview from "./ScoreOverview";

const Loading = () => (
  <div role="status" aria-label="Loading audit">
    <div className="mb-6 flex h-16 flex-col justify-between sm:h-14">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-5 w-72" />
    </div>
    <PageColumns>
      <CardSkeleton className="h-96 @md/main:h-72 @4xl/main:col-span-2 @4xl/main:h-48" />
      <CardSkeleton className="h-96" />
      <CardSkeleton className="h-96" />
    </PageColumns>
  </div>
);

const NotFound = () => (
  <Card>
    <CardMessage
      icon={SearchX}
      title="Audit not found"
      titleAs="h1"
      action={
        <Link
          href={RoutePaths.WEBSITES}
          className={buttonVariants({ variant: "outline" })}
        >
          Back to websites
        </Link>
      }
    >
      Its website may have been deleted.
    </CardMessage>
  </Card>
);

const Progress = ({ audit }: { audit: Details }) => (
  <Card>
    <div role="status" className="flex flex-col items-center py-10 text-center">
      <LoaderCircle
        className="size-8 animate-spin text-(--color-primary)"
        aria-hidden
      />
      <h2 className="mt-5 text-md font-semibold">
        {audit.status === "processing" && "Reading the website"}
        {audit.status === "pending" &&
          (audit.retryAt ? "Trying again soon" : "Waiting for its turn")}
      </h2>
      <p className="mt-1 max-w-md text-(--text-secondary)">
        {audit.retryAt
          ? `${audit.failureReason} The next attempt starts at ${formatDateTime(audit.retryAt)}.`
          : "This usually takes less than a minute. The report appears here by itself."}
      </p>
    </div>
  </Card>
);

const Failure = ({ audit }: { audit: Details }) => (
  <Card>
    <CardMessage
      icon={CircleAlert}
      title="The website could not be audited"
      action={
        <Link
          href={getWebsitePath(audit.website.id)}
          className={buttonVariants({ variant: "outline" })}
        >
          Back to the website
        </Link>
      }
    >
      {audit.failureReason} You can start another audit after a few minutes.
    </CardMessage>
  </Card>
);

type HeadingProps = { audit: Details; action?: ReactNode };

const Heading = ({ audit, action }: HeadingProps) => (
  <PageHeading
    title="Audit report"
    description={
      <>
        <TextLink href={getWebsitePath(audit.website.id)}>
          {audit.website.name}
        </TextLink>
        , {formatDateTime(audit.finishedAt ?? audit.createdAt)}
      </>
    }
    action={action}
  />
);

type ReportViewProps = { auditId: string; report: Report };

const ReportView = ({ auditId, report }: ReportViewProps) => {
  const issues = groupIssues(report.issues);
  return (
    <PageColumns>
      <ScoreOverview
        report={report}
        problemCount={issues.length}
        className="@4xl/main:col-span-2"
      />
      <div className="min-w-0 space-y-6">
        {issues.length > 0 && (
          <RecommendationsCard auditId={auditId} report={report} />
        )}
        <IssueList issues={issues} />
        <AuditedPages pages={report.pages} />
      </div>
      <div>
        <CheckList checks={report.checks} />
      </div>
    </PageColumns>
  );
};

const AuditDetails = ({ auditId }: { auditId: string }) => {
  const { data: audit, error, isFetching, refetch } = useAudit(auditId);

  if (getApiErrorCode(error) === "NOT_FOUND") return <NotFound />;
  if (!audit) {
    return error ? (
      <Card>
        <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
      </Card>
    ) : (
      <Loading />
    );
  }

  if (audit.report) {
    return (
      <AssistantProvider auditId={audit.id} report={audit.report}>
        <Heading audit={audit} action={<AskButton>Ask AI</AskButton>} />
        <ReportView auditId={audit.id} report={audit.report} />
      </AssistantProvider>
    );
  }

  return (
    <>
      <Heading audit={audit} />
      {audit.status === "failed" ? (
        <Failure audit={audit} />
      ) : (
        <Progress audit={audit} />
      )}
    </>
  );
};

export default AuditDetails;
