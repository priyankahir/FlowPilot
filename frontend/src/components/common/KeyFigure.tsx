import type { ReactNode } from "react";

type KeyFigureProps = {
  label: string;
  value: ReactNode;
  /** Stands at the end of the line of the value. */
  aside?: ReactNode;
  children?: ReactNode;
};

/** A value that matters, with its name above it and an explanation below. */
const KeyFigure = ({ label, value, aside, children }: KeyFigureProps) => (
  <div>
    <p className="text-xs font-medium text-(--text-secondary)">{label}</p>
    <div className="mt-1.5 flex items-baseline justify-between gap-4">
      <p className="text-lg font-semibold tabular-nums">{value}</p>
      {aside && <p className="text-xs text-(--text-secondary)">{aside}</p>}
    </div>
    <div className="mt-1 text-xs text-(--text-secondary)">{children}</div>
  </div>
);

export default KeyFigure;
