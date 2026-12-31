import { Radar } from "lucide-react";

const Logo = () => (
  <span className="inline-flex items-center gap-2.5 text-lg font-semibold tracking-tight">
    <span className="flex size-9 items-center justify-center rounded-lg bg-[linear-gradient(175.46deg,#f59e1a_3.49%,#d48108_96.14%)] text-(--color-primary-contrast)">
      <Radar className="size-5" aria-hidden />
    </span>
    FlowPilot
  </span>
);

export default Logo;
