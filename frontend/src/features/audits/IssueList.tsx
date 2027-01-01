"use client";

import CardMessage from "@/components/common/CardMessage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ChevronDown, CircleCheck } from "lucide-react";
import { useState } from "react";
import type { Category } from "./audits.service";
import type { IssueGroup } from "./groupIssues";
import { CATEGORY_LABELS, SEVERITY_BADGES } from "./labels";

const Places = ({ places }: Pick<IssueGroup, "places">) => (
  <ul className="space-y-3">
    {places.map(({ url, description }) => (
      <li key={url}>
        <p>{description}</p>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-sm text-xs break-all text-(--text-link) underline-offset-4 hover:underline"
        >
          {url}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </li>
    ))}
  </ul>
);

type IssueItemProps = { issue: IssueGroup; isOpen: boolean };

const IssueItem = ({ issue, isOpen }: IssueItemProps) => {
  const { label, variant } = SEVERITY_BADGES[issue.severity];
  const count = issue.places.length;
  return (
    <li>
      <details open={isOpen} className="group">
        <summary className="flex cursor-pointer items-center gap-3 px-(--card-padding) py-3.5 transition-colors hover:bg-(--bg-surface-hover) focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden">
          <span className="w-18 shrink-0">
            <Badge variant={variant}>{label}</Badge>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{issue.title}</span>
            <span className="block text-xs text-(--text-secondary)">
              {CATEGORY_LABELS[issue.category]}
              {count > 1 && ` · on ${count} pages`}
            </span>
          </span>
          <ChevronDown
            className="size-4 shrink-0 text-(--text-secondary) transition-transform group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <div className="grid gap-4 px-(--card-padding) pb-5 @2xl/main:pl-[calc(var(--card-padding)+5.25rem)]">
          <div className="rounded-lg border border-(--color-primary-border) bg-(--color-primary-subtle) px-3.5 py-3">
            <h4 className="text-xs font-semibold text-(--text-link)">
              How to fix it
            </h4>
            <p className="mt-1">{issue.recommendation}</p>
          </div>
          <div>
            <h4 className="mb-1.5 text-xs font-semibold text-(--text-secondary)">
              What was found
            </h4>
            <Places places={issue.places} />
          </div>
        </div>
      </details>
    </li>
  );
};

type FilterProps = {
  issues: IssueGroup[];
  value: Category | null;
  onChange: (value: Category | null) => void;
};

/** Left out while there is nothing to choose between. */
const CategoryFilter = ({ issues, value, onChange }: FilterProps) => {
  const categories = (Object.keys(CATEGORY_LABELS) as Category[]).filter(
    (category) => issues.some((issue) => issue.category === category),
  );
  if (categories.length < 2) return null;

  return (
    <div
      role="group"
      aria-label="Show problems of"
      className="flex flex-wrap gap-2 px-(--card-padding) pb-4"
    >
      {[null, ...categories].map((category) => (
        <Button
          key={category ?? "all"}
          size="sm"
          variant={category === value ? "primary" : "outline"}
          aria-pressed={category === value}
          onClick={() => onChange(category)}
        >
          {category ? CATEGORY_LABELS[category] : "All"}
          <span className="font-normal tabular-nums">
            {category
              ? issues.filter((issue) => issue.category === category).length
              : issues.length}
          </span>
        </Button>
      ))}
    </div>
  );
};

/** The problems of a report. The first one is open, to show that there is more to read. */
const IssueList = ({ issues }: { issues: IssueGroup[] }) => {
  const [category, setCategory] = useState<Category | null>(null);

  if (issues.length === 0) {
    return (
      <Card>
        <CardMessage icon={CircleCheck} tone="success" title="Nothing to fix">
          Every check that FlowPilot could run has passed.
        </CardMessage>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden p-0">
      <CardHeader title="What to fix" className="p-(--card-padding) pb-4" />
      <CategoryFilter issues={issues} value={category} onChange={setCategory} />
      <ul className="divide-y divide-(--border-muted) border-t border-(--border-muted)">
        {issues
          .filter((issue) => !category || issue.category === category)
          .map((issue) => (
            <IssueItem
              key={`${issue.check} ${issue.title}`}
              issue={issue}
              isOpen={issue === issues[0]}
            />
          ))}
      </ul>
    </Card>
  );
};

export default IssueList;
