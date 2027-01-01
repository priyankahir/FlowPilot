import { Card } from "@/components/ui/card";
import { ScoreBar, ScoreRing } from "@/components/ui/score";
import { cn } from "@/lib/utils";
import type { Report } from "./audits.service";
import { CATEGORY_LABELS } from "./labels";

const describeIssues = (count: number): string => {
  if (count === 0) return "No problems were found.";
  return count === 1
    ? "There is one problem to solve."
    : `There are ${count} different problems to solve. The most urgent come first.`;
};

type ScoreOverviewProps = {
  report: Report;
  problemCount: number;
  className?: string;
};

const ScoreOverview = ({
  report,
  problemCount,
  className,
}: ScoreOverviewProps) => (
  <Card
    className={cn(
      "dark midnight-panel grid items-center gap-6 @4xl/main:grid-cols-[auto_minmax(0,1fr)] @4xl/main:gap-10 @4xl/main:p-8",
      className,
    )}
  >
    <div className="flex items-center gap-5 @4xl/main:max-w-sm">
      <ScoreRing score={report.overallScore} />
      <div>
        <h2 className="text-lg font-semibold">Overall score</h2>
        <p className="mt-1 text-(--text-secondary)">
          {describeIssues(problemCount)}
        </p>
      </div>
    </div>
    <ul className="grid gap-x-8 gap-y-5 @md/main:grid-cols-2">
      {report.categoryScores.map(({ category, score }) => (
        <li key={category}>
          <ScoreBar label={CATEGORY_LABELS[category]} score={score} />
        </li>
      ))}
    </ul>
  </Card>
);

export default ScoreOverview;
