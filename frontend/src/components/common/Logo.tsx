import { cn } from "@/lib/utils";

/** Two wings on one curve that form an F: the lower one follows where the upper one leads. */
export const LogoMark = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 26 24"
    className={cn("h-6 w-auto shrink-0", className)}
    aria-hidden
  >
    <path
      className="fill-(--color-primary)"
      d="M0 8c0-4.8 3.7-8 8.5-8H26c-.6 4.8-4.6 8-9.7 8z"
    />
    <path
      className="fill-(--color-accent)"
      d="M0 24v-7.5C0 12.7 2.7 10 6.5 10H21c-.6 4.8-4.4 8-9.3 8H10c-1.3 0-2 .7-2 2v4z"
    />
  </svg>
);

/** The name fades out by itself in the narrow sidebar, so that only the mark is left. */
const Logo = () => (
  <span className="flex items-center gap-2.5">
    <LogoMark />
    <span className="text-lg font-semibold transition-opacity rail:opacity-0">
      FlowPilot
    </span>
  </span>
);

export default Logo;
