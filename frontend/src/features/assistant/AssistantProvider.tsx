"use client";

import type { Report } from "@/features/audits/audits.service";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useAskQuestion, useConversation } from "./assistant.service";
import AssistantPanel from "./AssistantPanel";

type Assistant = {
  isBusy: boolean;
  open: () => void;
  /** Opens the panel and asks. If the user cannot ask, the panel says why. */
  ask: (question: string) => void;
};

/** Null where there is no assistant, which hides everything that leads to it. */
const AssistantContext = createContext<Assistant | null>(null);

export const useAssistant = () => useContext(AssistantContext);

type AssistantProviderProps = {
  auditId: string;
  report: Report;
  children: ReactNode;
};

const AssistantProvider = ({
  auditId,
  report,
  children,
}: AssistantProviderProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const conversation = useConversation(auditId);
  const askQuestion = useAskQuestion(auditId);

  const { data } = conversation;
  const isConfigured = data?.availability !== "not_configured";

  const open = () => setIsOpen(true);
  const ask = (question: string) => {
    open();
    if (data?.availability === "available" && data.questionsLeft > 0) {
      askQuestion.mutate(question);
    }
  };
  const isBusy = askQuestion.isPending || conversation.isPending;

  return (
    <AssistantContext value={isConfigured ? { isBusy, open, ask } : null}>
      {children}
      {isConfigured && (
        <AssistantPanel
          auditId={auditId}
          report={report}
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          conversation={conversation}
          askQuestion={askQuestion}
          onAsk={ask}
        />
      )}
    </AssistantContext>
  );
};

export default AssistantProvider;
