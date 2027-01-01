"use client";

import { Button } from "@/components/ui/button";
import { ArrowUp } from "lucide-react";
import {
  useState,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { MAX_QUESTION_LENGTH, type Conversation } from "./assistant.service";

const SHOW_LENGTH_FROM = MAX_QUESTION_LENGTH - 100;

type QuestionFormProps = Pick<
  Conversation,
  "questionsLeft" | "questionsPerDay"
> & {
  fieldRef: RefObject<HTMLTextAreaElement | null>;
  isBusy: boolean;
  onAsk: (question: string) => void;
};

const QuestionForm = ({
  fieldRef,
  isBusy,
  onAsk,
  questionsLeft,
  questionsPerDay,
}: QuestionFormProps) => {
  const [text, setText] = useState("");
  const question = text.trim();

  const submit = (event: FormEvent | KeyboardEvent) => {
    event.preventDefault();
    if (!question || isBusy) return;
    onAsk(question);
    setText("");
  };

  const sendWithEnter = (event: KeyboardEvent) => {
    // While a word is being composed, as with a Hindi keyboard, Enter only accepts it.
    const isSend = event.key === "Enter" && !event.shiftKey;
    if (isSend && !event.nativeEvent.isComposing) submit(event);
  };

  return (
    <form onSubmit={submit}>
      <div className="flex items-end gap-2 rounded-xl border border-(--border-input) bg-(--bg-input) p-1.5 transition-[border-color,box-shadow] focus-within:border-(--color-primary) focus-within:ring-3 focus-within:ring-(--focus-halo) hover:border-(--text-muted) focus-within:hover:border-(--color-primary)">
        <textarea
          ref={fieldRef}
          aria-label="Your question"
          placeholder="Ask about this report"
          rows={1}
          maxLength={MAX_QUESTION_LENGTH}
          enterKeyHint="send"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={sendWithEnter}
          className="field-sizing-content max-h-36 min-h-(--control-height) min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 text-base placeholder:text-(--text-secondary) focus:outline-none lg:py-2 lg:text-sm"
        />
        <Button
          type="submit"
          size="icon"
          aria-label="Send question"
          disabled={!question || isBusy}
        >
          <ArrowUp className="size-4" aria-hidden />
        </Button>
      </div>
      <p className="mt-2 flex flex-wrap justify-between gap-x-4 text-xs text-(--text-secondary)">
        <span>
          {text.length >= SHOW_LENGTH_FROM
            ? `${MAX_QUESTION_LENGTH - text.length} characters left`
            : "Answers can be wrong. Check them."}
        </span>
        <span className="tabular-nums">
          {questionsLeft} of {questionsPerDay} left today
        </span>
      </p>
    </form>
  );
};

export default QuestionForm;
