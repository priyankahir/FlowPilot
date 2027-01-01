import { Card } from "@/components/ui/card";
import { AnswerPicture, PlanPicture } from "./aiPictures";
import SectionHeading from "./SectionHeading";

const FEATURES = [
  {
    title: "A plan with finished texts",
    text: "The AI writes what to do first, and the titles, descriptions and code for your pages. FlowPilot checks each text and calculates its points.",
    Picture: PlanPicture,
  },
  {
    title: "Answers to your questions",
    text: "Ask about a problem or the whole report, in your own language. The answer appears while the AI writes it, and uses only what the audit has found.",
    Picture: AnswerPicture,
  },
];

const AiFeatures = () => (
  <section aria-labelledby="ai">
    <SectionHeading
      id="ai"
      title="An AI that has read your report"
      text="Part of the Pro and Business plans."
    />
    {/* The rows are shared, so that both pictures have the same height. */}
    <ul className="mt-8 grid gap-4 sm:gap-6 lg:grid-cols-2 lg:grid-rows-[1fr_auto] lg:gap-y-0">
      {FEATURES.map(({ title, text, Picture }) => (
        <li
          key={title}
          className="reveal grid lg:row-span-2 lg:grid-rows-subgrid"
        >
          <Card className="grid overflow-hidden p-0 lg:row-span-2 lg:grid-rows-subgrid">
            <div
              className="picture-stage flex min-h-64 items-center justify-center border-b border-(--border-muted) px-4 py-6 sm:px-6"
              aria-hidden
            >
              <Picture />
            </div>
            <div className="p-(--card-padding)">
              <h3 className="text-md font-semibold">{title}</h3>
              <p className="mt-1 text-(--text-secondary)">{text}</p>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  </section>
);

export default AiFeatures;
