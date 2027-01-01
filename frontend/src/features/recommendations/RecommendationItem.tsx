import DisclosureItem, {
  DisclosureAdvice,
  DisclosureSection,
  PageLink,
} from "@/components/common/DisclosureItem";
import { Button } from "@/components/ui/button";
import type { AuditedPage } from "@/features/audits/audits.service";
import { SEVERITY_BADGES } from "@/features/audits/labels";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { useState } from "react";
import FixPreview from "./FixPreview";
import { EFFORT_LABELS, formatPoints, getCategoryLabel } from "./labels";
import type { Recommendation } from "./recommendations.service";

const FIXES_AT_FIRST = 2;

type FixListProps = Pick<Recommendation, "fixes"> & { pages: AuditedPage[] };

const FixList = ({ fixes, pages }: FixListProps) => {
  const [showsAll, setShowsAll] = useState(false);
  const hiddenCount = showsAll ? 0 : fixes.length - FIXES_AT_FIRST;
  return (
    <div className="space-y-4">
      {(hiddenCount > 0 ? fixes.slice(0, FIXES_AT_FIRST) : fixes).map((fix) => (
        <FixPreview
          key={`${fix.kind} ${fix.page} ${fix.after}`}
          fix={fix}
          current={pages.find(({ url }) => url === fix.page) ?? {}}
        />
      ))}
      {hiddenCount > 0 && (
        <Button variant="outline" size="sm" onClick={() => setShowsAll(true)}>
          {`Show ${hiddenCount} more`}
        </Button>
      )}
    </div>
  );
};

type RecommendationItemProps = {
  item: Recommendation;
  pages: AuditedPage[];
  isOpen: boolean;
  /** Left out while the list is about to be replaced. */
  onMark?: (isDone: boolean) => void;
};

const RecommendationItem = ({
  item,
  pages,
  isOpen,
  onMark,
}: RecommendationItemProps) => (
  <DisclosureItem
    leading={
      <label className="relative flex cursor-pointer p-2 has-disabled:cursor-default">
        <input
          type="checkbox"
          aria-label={`Done: ${item.title}`}
          checked={item.isDone}
          disabled={!onMark}
          onChange={(event) => onMark?.(event.target.checked)}
          className="peer size-5 cursor-[inherit] appearance-none rounded-md border border-(--border-input) bg-(--bg-input) transition-colors checked:border-(--success-icon) checked:bg-(--success-icon) disabled:opacity-60"
        />
        <Check
          className="pointer-events-none absolute inset-0 m-auto hidden size-3.5 text-(--bg-surface) peer-checked:block"
          strokeWidth={3}
          aria-hidden
        />
      </label>
    }
    badge={SEVERITY_BADGES[item.priority]}
    title={
      <span
        className={cn(
          item.isDone && "text-(--text-secondary) line-through decoration-1",
        )}
      >
        {item.title}
      </span>
    }
    description={
      <>
        {getCategoryLabel(item.category)} · {EFFORT_LABELS[item.effort]}
        {item.scoreGain > 0 && (
          <>
            {" · "}
            <span className="font-medium whitespace-nowrap text-(--success-text)">
              {formatPoints(item.scoreGain)}
            </span>
          </>
        )}
      </>
    }
    isOpen={isOpen}
  >
    <DisclosureAdvice title="What to do">
      <p>{item.suggestedImprovement}</p>
      {item.steps.length > 0 && (
        <ol className="mt-2 list-decimal space-y-1 pl-5 marker:text-(--text-secondary)">
          {item.steps.map((step) => (
            <li key={step} className="wrap-anywhere">
              {step}
            </li>
          ))}
        </ol>
      )}
    </DisclosureAdvice>
    {item.fixes.length > 0 && (
      <DisclosureSection title="Ready to use">
        <FixList fixes={item.fixes} pages={pages} />
      </DisclosureSection>
    )}
    <DisclosureSection title="Why it matters">
      <p>
        {item.problem} {item.explanation}
      </p>
      <p className="mt-2">{item.expectedBenefit}</p>
    </DisclosureSection>
    <DisclosureSection title="Start with">
      <PageLink url={item.affectedPage} />
    </DisclosureSection>
  </DisclosureItem>
);

export default RecommendationItem;
