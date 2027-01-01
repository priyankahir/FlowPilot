import KeyFigure from "@/components/common/KeyFigure";
import { LogoMark } from "@/components/common/Logo";
import { Badge } from "@/components/ui/badge";
import { Meter } from "@/components/ui/meter";
import { cn } from "@/lib/utils";
import { Laptop, Smartphone } from "lucide-react";

const PANEL_CLASS =
  "rounded-xl border border-(--border-default) bg-(--bg-surface) shadow-(--shadow-raised)";

/** The three facts at the top of the dashboard. */
export const OverviewPicture = () => (
  <div
    className={cn(
      PANEL_CLASS,
      "grid w-full max-w-xl grid-cols-2 *:p-4 sm:grid-cols-[1fr_1.5fr_1fr] sm:*:not-first:border-l sm:*:not-first:border-(--border-muted)",
    )}
  >
    <KeyFigure label="Plan" value="Pro">
      Paid for 30 days
    </KeyFigure>
    <div className="max-sm:order-last max-sm:col-span-2 max-sm:border-t max-sm:border-(--border-muted)">
      <KeyFigure label="Websites" value="5 of 10" aside="5 left">
        <Meter label="Websites" value={5} max={10} className="mt-2.5" />
      </KeyFigure>
    </div>
    <KeyFigure label="Shortest interval" value="Every hour">
      For each website
    </KeyFigure>
  </div>
);

const WEBSITES = [
  { name: "Online shop", interval: "6 hours", isPaused: false },
  { name: "Spring campaign", interval: "24 hours", isPaused: true },
];

export const PausePicture = () => (
  <ul className={cn(PANEL_CLASS, "w-full max-w-72")}>
    {WEBSITES.map(({ name, interval, isPaused }) => (
      <li
        key={name}
        className="flex items-center justify-between gap-3 px-4 py-3 not-first:border-t not-first:border-(--border-muted)"
      >
        <div>
          <p className="font-medium">{name}</p>
          <p className="text-xs text-(--text-secondary)">Every {interval}</p>
        </div>
        <Badge variant={isPaused ? "neutral" : "success"} hasDot>
          {isPaused ? "Paused" : "Active"}
        </Badge>
      </li>
    ))}
  </ul>
);

const DEVICES = [
  { icon: Laptop, name: "This device", isSignedIn: true },
  { icon: Smartphone, name: "Your old phone", isSignedIn: false },
];

export const DevicesPicture = () => (
  <ul className="w-full max-w-72 space-y-2.5">
    {DEVICES.map(({ icon: Icon, name, isSignedIn }) => (
      <li
        key={name}
        className={cn(PANEL_CLASS, "flex items-center gap-3 px-3.5 py-3")}
      >
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            isSignedIn
              ? "bg-(--color-primary-subtle) text-(--text-link)"
              : "bg-(--bg-muted) text-(--text-secondary-strong)",
          )}
        >
          <Icon className="size-4.5" />
        </span>
        <div>
          <p className="font-medium">{name}</p>
          <p className="text-xs text-(--text-secondary)">
            {isSignedIn ? "Stays signed in" : "Signed out"}
          </p>
        </div>
      </li>
    ))}
  </ul>
);

const ThemeWindow = ({ className }: { className: string }) => (
  <div
    className={cn(
      "absolute w-44 overflow-hidden rounded-xl border border-(--border-default) bg-(--bg-app) shadow-(--shadow-float)",
      className,
    )}
  >
    <div className="flex h-8 items-center border-b border-(--border-default) bg-(--bg-surface) px-3">
      <LogoMark className="h-3.5" />
    </div>
    <div className="space-y-2 p-3">
      <div className="h-2 w-1/2 rounded-full bg-(--text-primary)" />
      <div className="space-y-1.5 rounded-md border border-(--border-default) bg-(--bg-surface) p-2">
        <div className="h-1.5 w-full rounded-full bg-(--border-input)" />
        <div className="h-1.5 w-2/3 rounded-full bg-(--border-input)" />
      </div>
      <div className="h-4 w-14 rounded-sm bg-(--color-primary-solid)" />
    </div>
  </div>
);

export const ThemePicture = () => (
  <div className="relative h-40 w-68">
    <ThemeWindow className="light top-0 left-0" />
    <ThemeWindow className="dark right-0 bottom-0" />
  </div>
);

/** A paid period on a line, and the plan that follows it. */
export const PeriodPicture = () => (
  <div className={cn(PANEL_CLASS, "w-full max-w-72 p-4")}>
    <div className="flex items-center justify-between font-medium">
      <span>Pro</span>
      <span className="text-(--text-secondary)">Free</span>
    </div>
    <div className="mt-3 flex items-center gap-1.5">
      <span className="h-2 flex-3 rounded-full bg-(--color-primary)" />
      <span className="size-3 rounded-full border-2 border-(--color-primary) bg-(--bg-surface)" />
      <span className="flex-1 border-t-2 border-dashed border-(--border-input)" />
    </div>
    <div className="mt-3 flex justify-between text-xs text-(--text-secondary)">
      <span>Day 1</span>
      <span>Day 30</span>
      <span>No charge</span>
    </div>
  </div>
);
