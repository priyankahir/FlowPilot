import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import SectionHeading from "./SectionHeading";
import {
  AddressPicture,
  PriorityPicture,
  SchedulePicture,
} from "./stepPictures";

const STEPS = [
  {
    title: "Add a website",
    text: "Save its address and choose how often it is audited.",
    isReady: true,
    Picture: AddressPicture,
  },
  {
    title: "Audits on a schedule",
    text: "Each website is checked as often as you chose.",
    isReady: false,
    Picture: SchedulePicture,
  },
  {
    title: "Prioritised recommendations",
    text: "The results become a list that starts with what matters most.",
    isReady: false,
    Picture: PriorityPicture,
  },
];

const HowItWorks = () => (
  <section aria-labelledby="how-it-works">
    <SectionHeading
      id="how-it-works"
      title="How FlowPilot works"
      text="The first step works today. The other two are being built."
    />
    <ol className="mt-8 grid gap-4 sm:gap-6 lg:grid-cols-3">
      {STEPS.map(({ title, text, isReady, Picture }, index) => (
        <li key={title} className="reveal grid">
          <Card className="overflow-hidden p-0 sm:grid sm:grid-cols-2 lg:block">
            <div
              className="picture-stage flex h-48 items-center justify-center border-b border-(--border-muted) px-6 sm:border-r sm:border-b-0 lg:border-r-0 lg:border-b"
              aria-hidden
            >
              <Picture />
            </div>
            <div className="self-center p-(--card-padding)">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-(--text-link)">
                  Step {index + 1}
                </span>
                <Badge variant={isReady ? "success" : "neutral"} hasDot>
                  {isReady ? "Works today" : "Being built"}
                </Badge>
              </div>
              <h3 className="mt-3 text-md font-semibold">{title}</h3>
              <p className="mt-1 text-(--text-secondary)">{text}</p>
            </div>
          </Card>
        </li>
      ))}
    </ol>
  </section>
);

export default HowItWorks;
