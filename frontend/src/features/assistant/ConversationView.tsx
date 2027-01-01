import CopyButton from "@/components/common/CopyButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { getCheckLabel } from "@/features/audits/labels";
import { getApiErrorMessage } from "@/lib/apiError";
import { ArrowRight, LoaderCircle, RefreshCw } from "lucide-react";
import AnswerText from "./AnswerText";
import type { Question } from "./assistant.service";

type QuestionButtonsProps = {
  title: string;
  questions: string[];
  onAsk: (question: string) => void;
};

export const QuestionButtons = ({
  title,
  questions,
  onAsk,
}: QuestionButtonsProps) => (
  <div>
    <h3 className="mb-2 text-xs font-semibold text-(--text-secondary)">
      {title}
    </h3>
    <ul className="space-y-2">
      {questions.map((question) => (
        <li key={question}>
          <button
            type="button"
            onClick={() => onAsk(question)}
            className="flex min-h-(--control-height) w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-(--border-input) bg-(--bg-surface) px-3.5 py-2 text-left font-medium shadow-(--shadow-card) transition-colors hover:border-(--text-muted) hover:bg-(--bg-surface-hover)"
          >
            <span className="min-w-0 wrap-anywhere">{question}</span>
            <ArrowRight
              className="size-4 shrink-0 text-(--text-secondary)"
              aria-hidden
            />
          </button>
        </li>
      ))}
    </ul>
  </div>
);

const Reading = () => (
  <p className="flex items-center gap-2 text-(--text-secondary)">
    <LoaderCircle
      className="size-4 animate-spin text-(--color-primary)"
      aria-hidden
    />
    Reading the report
  </p>
);

const AnswerFooter = ({ answer, checks }: Question) => (
  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
    <div className="flex flex-wrap items-center gap-1.5">
      {checks.length > 0 && (
        <span className="mr-0.5 text-xs text-(--text-secondary)">About</span>
      )}
      {checks.map((check) => (
        <Badge key={check}>{getCheckLabel(check)}</Badge>
      ))}
    </div>
    <CopyButton text={answer} label="Copy answer" />
  </div>
);

type ConversationViewProps = {
  questions: Question[];
  isAnswering: boolean;
  error: Error | null;
  onRetry: () => void;
};

/** The answer to the last question may be missing, still growing, or have failed. */
const ConversationView = ({
  questions,
  isAnswering,
  error,
  onRetry,
}: ConversationViewProps) => (
  <div
    role="log"
    aria-label="Conversation"
    // A growing answer is read out once, when it is complete.
    aria-busy={isAnswering}
  >
    <ol className="space-y-7">
      {questions.map((entry, index) => {
        const isLast = index === questions.length - 1;
        const isComplete = !isLast || (!isAnswering && !error);
        return (
          <li key={index} className="space-y-4">
            <p className="ml-auto w-fit max-w-[88%] rounded-xl rounded-br-sm bg-(--color-primary-subtle) px-3.5 py-2 wrap-anywhere whitespace-pre-wrap">
              <span className="sr-only">You asked: </span>
              {entry.question}
            </p>
            {entry.answer && <AnswerText>{entry.answer}</AnswerText>}
            {isComplete && <AnswerFooter {...entry} />}
            {isLast && isAnswering && !entry.answer && <Reading />}
            {isLast && error && (
              <div className="space-y-3">
                <Notice variant="danger" role="alert">
                  {getApiErrorMessage(error)}
                </Notice>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={RefreshCw}
                  onClick={onRetry}
                >
                  Try again
                </Button>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  </div>
);

export default ConversationView;
