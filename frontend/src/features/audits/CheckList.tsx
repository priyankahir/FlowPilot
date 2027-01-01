import { Card, CardHeader } from "@/components/ui/card";
import { ScoreBadge } from "@/components/ui/score";
import type { Category, Report } from "./audits.service";
import { CATEGORY_LABELS, getCheckLabel } from "./labels";

/** Every check with its own score, so that the overall score can be followed. */
const CheckList = ({ checks }: Pick<Report, "checks">) => (
  <Card className="space-y-4">
    <CardHeader
      title="How the score is made"
      description="Each check, averaged over the pages."
    />
    {(Object.keys(CATEGORY_LABELS) as Category[]).map((category) => {
      const own = checks.filter((check) => check.category === category);
      return (
        own.length > 0 && (
          <section key={category} aria-label={CATEGORY_LABELS[category]}>
            <h3 className="text-xs font-semibold text-(--text-secondary)">
              {CATEGORY_LABELS[category]}
            </h3>
            <ul className="mt-1 divide-y divide-(--border-muted)">
              {own.map(({ id, score }) => (
                <li
                  key={id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  {getCheckLabel(id)}
                  <ScoreBadge score={score} />
                </li>
              ))}
            </ul>
          </section>
        )
      );
    })}
    <p className="border-t border-(--border-muted) pt-4 text-xs text-(--text-secondary)">
      FlowPilot reads the HTML and does not run a browser. The response time is
      not a Core Web Vital, and the accessibility checks do not replace a full
      WCAG audit.
    </p>
  </Card>
);

export default CheckList;
