"use client";

import ConfirmDialog from "@/components/common/ConfirmDialog";
import KeyFigure from "@/components/common/KeyFigure";
import { showToast } from "@/components/feedback/showToast";
import { Button } from "@/components/ui/button";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { Meter } from "@/components/ui/meter";
import { Notice } from "@/components/ui/notice";
import type { Report } from "@/features/audits/audits.service";
import { getApiErrorMessage } from "@/lib/apiError";
import { ArrowRight, LoaderCircle, PencilLine } from "lucide-react";
import { useState, type ReactNode } from "react";
import CopyButton from "./CopyButton";
import { formatPlan } from "./formatPlan";
import RecommendationItem from "./RecommendationItem";
import {
  isInProgress,
  useMarkRecommendation,
  useRequestRecommendations,
  type Recommendations,
} from "./recommendations.service";

const RewriteButton = ({ auditId }: { auditId: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const rewrite = useRequestRecommendations(auditId, "rewrite");
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        leftIcon={PencilLine}
        onClick={() => setIsOpen(true)}
      >
        Write again
      </Button>
      <ConfirmDialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        isBusy={rewrite.isPending}
        title="Write another version?"
        confirmLabel="Write again"
        onConfirm={() =>
          rewrite.mutate(undefined, {
            onError: (error) => showToast("error", getApiErrorMessage(error)),
            onSettled: () => setIsOpen(false),
          })
        }
      >
        The AI says the same in other words. The new version replaces these
        texts and what you marked as done.
      </ConfirmDialog>
    </>
  );
};

const PotentialScore = ({ score, gain }: { score: number; gain: number }) => {
  const potential = Math.min(score + gain, 100);
  return (
    <KeyFigure
      label="Your score if you do everything"
      value={
        <span className="flex items-center gap-2">
          {score}
          <ArrowRight
            className="size-4 text-(--text-secondary)"
            role="img"
            aria-label="becomes"
          />
          <span className="text-(--success-text)">{potential}</span>
        </span>
      }
      aside="Calculated by the audit"
    >
      <div
        className="my-2 flex h-1.5 overflow-hidden rounded-full bg-(--border-default)"
        aria-hidden
      >
        <span className="bg-(--text-muted)" style={{ width: `${score}%` }} />
        <span
          className="bg-(--success-icon)"
          style={{ width: `${potential - score}%` }}
        />
      </div>
    </KeyFigure>
  );
};

const Progress = ({ items }: Pick<Recommendations, "items">) => {
  const doneCount = items.filter(({ isDone }) => isDone).length;
  return (
    <KeyFigure label="Progress" value={`${doneCount} of ${items.length} done`}>
      <Meter
        label="Recommendations done"
        value={doneCount}
        max={items.length}
        className="my-2"
      />
      {doneCount === items.length &&
        "Well done. The next audit shows what it changed."}
    </KeyFigure>
  );
};

type RecommendationPlanProps = {
  auditId: string;
  report: Report;
  title: ReactNode;
  data: Recommendations;
  /** Starts again after another version could not be written. */
  retryButton: ReactNode;
};

const RecommendationPlan = ({
  auditId,
  report,
  title,
  data,
  retryButton,
}: RecommendationPlanProps) => {
  const mark = useMarkRecommendation(auditId);
  const isRewriting = isInProgress(data);

  return (
    <Card className="overflow-hidden p-0">
      <div className="space-y-5 bg-linear-to-b from-(--info-bg) to-transparent p-(--card-padding)">
        <CardHeader
          title={title}
          action={
            <CopyButton text={formatPlan(data)} variant="outline">
              Copy all
            </CopyButton>
          }
        />
        {isRewriting && (
          <div role="status">
            <Notice icon={LoaderCircle}>
              {data.retryAt
                ? `${data.failureReason} Another attempt starts soon.`
                : "Another version is being written. You can read this one until then."}
            </Notice>
          </div>
        )}
        {data.status === "failed" && (
          <div className="space-y-2">
            <Notice variant="danger">
              The other version could not be written. {data.failureReason}
            </Notice>
            {data.availability === "available" && retryButton}
          </div>
        )}
        {data.summary && <p className="text-md">{data.summary}</p>}
        <div className="grid gap-5 @md/main:grid-cols-2 @md/main:gap-8">
          <PotentialScore score={report.overallScore} gain={data.scoreGain} />
          <Progress items={data.items} />
        </div>
      </div>
      <ol className="divide-y divide-(--border-muted) border-t border-(--border-muted)">
        {data.items.map((item, index) => (
          <RecommendationItem
            key={item.id}
            item={item}
            pages={report.pages}
            isOpen={index === 0}
            onMark={
              isRewriting
                ? undefined
                : (isDone) =>
                    mark.mutate(
                      { id: item.id, isDone },
                      {
                        onError: (error) =>
                          showToast("error", getApiErrorMessage(error)),
                      },
                    )
            }
          />
        ))}
      </ol>
      <CardFooter className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="text-xs text-(--text-secondary)">
          Written by an AI. Check each text before you use it.
        </p>
        {data.status === "completed" &&
          data.availability === "available" &&
          data.rewritesLeft > 0 && <RewriteButton auditId={auditId} />}
      </CardFooter>
    </Card>
  );
};

export default RecommendationPlan;
