import { formatShortDay } from "@/lib/format";
import type { ReactNode } from "react";

/** A round number above the highest value, whose half is a whole number too. */
export const getAxisMax = (highest: number): number => {
  for (let unit = 1; ; unit *= 10) {
    const max = [2, 4, 6, 10].find((step) => step * unit >= highest);
    if (max) return max * unit;
  }
};

export type Series = { label: string; values: number[] };

type ChartFrameProps = {
  dates: string[];
  series: Series[];
  max: number;
  format?: (value: number) => string;
  /** The marks, from the first day to the last. */
  children: ReactNode;
};

const Numbers = ({
  dates,
  series,
  format = String,
}: Pick<ChartFrameProps, "dates" | "series" | "format">) => (
  <details className="mt-4">
    <summary className="w-fit cursor-pointer rounded-sm py-1 text-xs font-medium text-(--text-link)">
      Show the numbers
    </summary>
    <table className="mt-2 w-full text-left text-xs tabular-nums">
      <thead className="text-(--text-secondary)">
        <tr>
          <th scope="col" className="py-1.5 font-medium">
            Day
          </th>
          {series.map(({ label }) => (
            <th
              key={label}
              scope="col"
              className="py-1.5 text-right font-medium"
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-(--border-muted)">
        {dates
          .map((date, index) => (
            <tr key={date}>
              <th scope="row" className="py-1.5 font-normal">
                {formatShortDay(date)}
              </th>
              {series.map(({ label, values }) => (
                <td key={label} className="py-1.5 text-right">
                  {format(values[index] ?? 0)}
                </td>
              ))}
            </tr>
          ))
          .reverse()}
      </tbody>
    </table>
  </details>
);

/** Axes and lines around a chart, and its numbers for everybody who cannot see or point at it. */
const ChartFrame = ({
  dates,
  series,
  max,
  format = String,
  children,
}: ChartFrameProps) => (
  <>
    <div className="mt-5 flex gap-3" aria-hidden>
      <ul className="flex h-48 flex-col justify-between text-right text-xs text-(--text-secondary) tabular-nums">
        {[max, max / 2, 0].map((value) => (
          <li key={value} className="-my-2 h-4.5">
            {format(value)}
          </li>
        ))}
      </ul>
      <div className="min-w-0 flex-1">
        <div className="relative h-48">
          <div className="absolute inset-0 flex flex-col justify-between *:h-px *:bg-(--border-muted) *:last:bg-(--border-default)">
            <div />
            <div />
            <div />
          </div>
          {children}
        </div>
        <div className="mt-2 flex justify-between text-xs text-(--text-secondary)">
          {[dates[0], dates[Math.floor(dates.length / 2)], dates.at(-1)].map(
            (date) => date && <span key={date}>{formatShortDay(date)}</span>,
          )}
        </div>
      </div>
    </div>
    <Numbers dates={dates} series={series} format={format} />
  </>
);

export default ChartFrame;
