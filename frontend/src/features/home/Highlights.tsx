import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  DevicesPicture,
  OverviewPicture,
  PausePicture,
  PeriodPicture,
  ThemePicture,
} from "./highlightPictures";
import SectionHeading from "./SectionHeading";

const HIGHLIGHTS = [
  {
    title: "One overview of your account",
    text: "Your plan, the websites it covers and the shortest audit interval are the first things you see.",
    Picture: OverviewPicture,
    isWide: true,
  },
  {
    title: "Pause without losing anything",
    text: "Stop a website for a while. Its address and its schedule stay saved.",
    Picture: PausePicture,
  },
  {
    title: "Other devices signed out",
    text: "A new password ends every other session of your account.",
    Picture: DevicesPicture,
  },
  {
    title: "Light and dark",
    text: "FlowPilot follows your device, or the theme that you choose.",
    Picture: ThemePicture,
  },
  {
    title: "Plans that end by themselves",
    text: "One payment covers 30 days. There is no renewal to cancel.",
    Picture: PeriodPicture,
  },
];

const Highlights = () => (
  <section aria-labelledby="highlights">
    <SectionHeading
      id="highlights"
      title="Ready to use today"
      text="While the audits are being built, all of this already works."
    />
    <ul className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-6">
      {HIGHLIGHTS.map(({ title, text, Picture, isWide }) => (
        <li
          key={title}
          className={cn(
            "reveal grid lg:col-span-2",
            isWide && "sm:col-span-2 lg:col-span-4",
          )}
        >
          <Card className="flex flex-col overflow-hidden p-0">
            <div
              className="picture-stage flex min-h-52 items-center justify-center border-b border-(--border-muted) px-6 py-5"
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

export default Highlights;
