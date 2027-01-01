"use client";

import LoadError from "@/components/common/LoadError";
import { Button, buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { RoutePaths } from "@/constants/routePaths";
import type { Report } from "@/features/audits/audits.service";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { formatDateTime } from "@/lib/format";
import { Clock, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { useRef, type ReactNode } from "react";
import type {
  Conversation,
  useAskQuestion,
  useConversation,
} from "./assistant.service";
import ConversationView, { QuestionButtons } from "./ConversationView";
import { getSuggestions } from "./getSuggestions";
import QuestionForm from "./QuestionForm";
import StartOver from "./StartOver";

/** From here on there is room for the panel next to the page. See variables.css. */
const DOCKED_QUERY = "(width >= 80rem)";

const Loading = () => (
  <div role="status" aria-label="Loading conversation" className="space-y-3">
    <Skeleton className="h-5 w-3/5" />
    <Skeleton className="h-10 w-full" />
    <Skeleton className="h-10 w-full" />
    <Skeleton className="h-10 w-full" />
  </div>
);

const Introduction = () => (
  <div>
    <h3 className="text-lg font-semibold">What do you want to know?</h3>
    <p className="mt-1 text-(--text-secondary)">
      The AI has read this report, the texts of your pages and what changed
      since the last audit. It explains problems and writes the texts to fix
      them.
    </p>
  </div>
);

const Examples = ({ questions }: { questions: string[] }) => (
  <div>
    <h3 className="mb-2 text-xs font-semibold text-(--text-secondary)">
      You could ask, for example
    </h3>
    <ul className="divide-y divide-(--border-muted) border-y border-(--border-muted)">
      {questions.map((question) => (
        <li key={question} className="py-2.5">
          {question}
        </li>
      ))}
    </ul>
  </div>
);

const LimitReached = ({ questionsPerDay, resetsAt }: Conversation) => (
  <Notice icon={Clock}>
    You have asked all {questionsPerDay} questions of today. You can ask again
    from {formatDateTime(resetsAt)}.
  </Notice>
);

const NotInPlan = () => (
  <div className="space-y-3">
    <p>
      Questions to the AI are part of the <strong>Pro</strong> and{" "}
      <strong>Business</strong> plans.
    </p>
    <Link
      href={RoutePaths.BILLING}
      className={buttonVariants({ fullWidth: true })}
    >
      Compare plans
    </Link>
  </div>
);

type AssistantPanelProps = {
  auditId: string;
  report: Report;
  isOpen: boolean;
  onClose: () => void;
  conversation: ReturnType<typeof useConversation>;
  askQuestion: ReturnType<typeof useAskQuestion>;
  onAsk: (question: string) => void;
};

const AssistantPanel = ({
  auditId,
  report,
  isOpen,
  onClose,
  conversation: { data, error, isFetching, refetch },
  askQuestion,
  onAsk,
}: AssistantPanelProps) => {
  const isDocked = useMediaQuery(DOCKED_QUERY);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const openerRef = useRef<Element>(null);

  const questions = data?.questions ?? [];
  const canAsk = data?.availability === "available" && data.questionsLeft > 0;
  const followUps = questions.at(-1)?.followUps ?? [];
  const suggestions = getSuggestions(report, data?.hasPreviousAudit ?? false);

  let content: ReactNode = <Loading />;
  if (!data && error) {
    content = (
      <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
    );
  } else if (data) {
    content = (
      <div className="space-y-6">
        {questions.length > 0 ? (
          <ConversationView
            questions={questions}
            isAnswering={askQuestion.isPending}
            error={askQuestion.error}
            onRetry={() =>
              askQuestion.variables && onAsk(askQuestion.variables)
            }
          />
        ) : (
          <Introduction />
        )}
        {canAsk && questions.length === 0 && (
          <QuestionButtons
            title="For a start"
            questions={suggestions}
            onAsk={onAsk}
          />
        )}
        {data.availability === "not_in_plan" && questions.length === 0 && (
          <Examples questions={suggestions} />
        )}
        {canAsk && followUps.length > 0 && (
          <QuestionButtons
            title="Ask next"
            questions={followUps}
            onAsk={onAsk}
          />
        )}
      </div>
    );
  }

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      modal={!isDocked}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="animate-fade-in fixed inset-0 z-40 bg-(--bg-overlay)" />
        <Dialog.Content
          aria-describedby={undefined}
          data-docked-panel
          onOpenAutoFocus={(event) => {
            openerRef.current = document.activeElement;
            event.preventDefault();
            // On a phone, the keyboard would cover half of the panel.
            const field = isDocked ? fieldRef.current : null;
            (field ?? (event.currentTarget as HTMLElement)).focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const isLost = document.activeElement === document.body;
            if (isLost && openerRef.current instanceof HTMLElement) {
              openerRef.current.focus({ preventScroll: true });
            }
          }}
          onInteractOutside={(event) => {
            if (isDocked) event.preventDefault();
          }}
          className="animate-drawer-in fixed inset-y-0 right-0 z-40 flex w-full flex-col border-(--border-default) bg-(--bg-surface) [--drawer-from:100%] focus:outline-none max-xl:shadow-(--shadow-float) sm:w-(--panel-width) sm:border-l"
        >
          <div className="flex h-(--header-height) shrink-0 items-center gap-1 border-b border-(--border-default) pr-2 pl-4 sm:pl-5">
            <Dialog.Title className="mr-auto flex items-center gap-2 text-md font-semibold">
              <Sparkles className="size-4 text-(--color-accent)" aria-hidden />
              Ask AI
            </Dialog.Title>
            {questions.length > 0 && (
              <StartOver
                auditId={auditId}
                isDisabled={askQuestion.isPending}
                onCleared={askQuestion.reset}
              />
            )}
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Close">
                <X className="size-5" aria-hidden />
              </Button>
            </Dialog.Close>
          </div>

          {/* Reversed, so that the browser keeps the end in view while an answer grows. */}
          <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain">
            <div className="mb-auto px-4 py-5 sm:px-5">{content}</div>
          </div>

          {data && (
            <div className="shrink-0 border-t border-(--border-default) p-4 sm:px-5">
              {data.availability === "not_in_plan" ? (
                <NotInPlan />
              ) : canAsk ? (
                <QuestionForm
                  fieldRef={fieldRef}
                  isBusy={askQuestion.isPending}
                  onAsk={onAsk}
                  questionsLeft={data.questionsLeft}
                  questionsPerDay={data.questionsPerDay}
                />
              ) : (
                <LimitReached {...data} />
              )}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default AssistantPanel;
