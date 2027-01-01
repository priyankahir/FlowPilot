"use client";

import { Button, type ButtonProps } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { useAssistant } from "./AssistantProvider";

type AskButtonProps = Pick<
  ButtonProps,
  "variant" | "size" | "className" | "children"
> & {
  /** Asked at once. Without it, the button only opens the assistant. */
  question?: string;
};

const AskButton = ({ question, ...props }: AskButtonProps) => {
  const assistant = useAssistant();
  if (!assistant) return null;
  return (
    <Button
      leftIcon={Sparkles}
      disabled={question !== undefined && assistant.isBusy}
      onClick={() => (question ? assistant.ask(question) : assistant.open())}
      {...props}
    />
  );
};

export default AskButton;
