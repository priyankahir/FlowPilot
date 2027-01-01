import { Card } from "@/components/ui/card";
import { ChevronDown } from "lucide-react";
import { QUESTIONS } from "./questionList";
import SectionHeading from "./SectionHeading";

const Questions = () => (
  <section
    aria-labelledby="questions"
    className="grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-12"
  >
    <SectionHeading
      id="questions"
      title="Questions and answers"
      text="What works today, and what it costs."
      className="lg:text-left"
    />
    <Card className="divide-y divide-(--border-muted) p-0">
      {QUESTIONS.map(({ question, answer }, index) => (
        <details key={question} open={index === 0} className="group">
          <summary className="flex cursor-pointer items-center justify-between gap-4 rounded-xl px-(--card-padding) py-4 text-md font-medium hover:text-(--text-link) [&::-webkit-details-marker]:hidden">
            {question}
            <ChevronDown
              className="size-4.5 shrink-0 text-(--text-secondary) transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <p className="px-(--card-padding) pr-12 pb-5 text-(--text-secondary)">
            {answer}
          </p>
        </details>
      ))}
    </Card>
  </section>
);

export default Questions;
