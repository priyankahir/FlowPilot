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
    Picture: AddressPicture,
  },
  {
    title: "Audits on a schedule",
    text: "The first audit starts within a minute, the next ones at your interval.",
    Picture: SchedulePicture,
  },
  {
    title: "Reports in order of urgency",
    text: "Each problem says where it is and how to fix it.",
    Picture: PriorityPicture,
  },
];

const HowItWorks = () => (
  <section aria-labelledby="how-it-works">
    <SectionHeading
      id="how-it-works"
      title="How FlowPilot works"
      text="From an address to a list of things to fix."
    />
    <ol className="mt-8 grid gap-4 sm:gap-6 lg:grid-cols-3">
      {STEPS.map(({ title, text, Picture }, index) => (
        <li key={title} className="reveal grid">
          <Card className="overflow-hidden p-0 sm:grid sm:grid-cols-2 lg:block">
            <div
              className="picture-stage flex h-48 items-center justify-center border-b border-(--border-muted) px-6 sm:border-r sm:border-b-0 lg:border-r-0 lg:border-b"
              aria-hidden
            >
              <Picture />
            </div>
            <div className="self-center p-(--card-padding)">
              <p className="text-xs font-semibold text-(--text-link)">
                Step {index + 1}
              </p>
              <h3 className="mt-2 text-md font-semibold">{title}</h3>
              <p className="mt-1 text-(--text-secondary)">{text}</p>
            </div>
          </Card>
        </li>
      ))}
    </ol>
  </section>
);

export default HowItWorks;
