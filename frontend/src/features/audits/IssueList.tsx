"use client";

import CardMessage from "@/components/common/CardMessage";
import DisclosureItem, {
  DisclosureAdvice,
  DisclosureList,
  DisclosureSection,
  PageLink,
} from "@/components/common/DisclosureItem";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import AskButton from "@/features/assistant/AskButton";
import { CircleCheck } from "lucide-react";
import { useState } from "react";
import type { Category } from "./audits.service";
import type { IssueGroup } from "./groupIssues";
import { CATEGORY_LABELS, SEVERITY_BADGES } from "./labels";

const Places = ({ places }: Pick<IssueGroup, "places">) => (
  <ul className="space-y-3">
    {places.map(({ url, description }) => (
      <li key={url}>
        <p>{description}</p>
        <PageLink url={url} />
      </li>
    ))}
  </ul>
);

const IssueItem = ({ issue }: { issue: IssueGroup }) => {
  const count = issue.places.length;
  return (
    <DisclosureItem
      badge={SEVERITY_BADGES[issue.severity]}
      title={issue.title}
      description={
        CATEGORY_LABELS[issue.category] +
        (count > 1 ? ` · on ${count} pages` : "")
      }
    >
      <DisclosureAdvice title="How to fix it">
        {issue.recommendation}
      </DisclosureAdvice>
      <DisclosureSection title="What was found">
        <Places places={issue.places} />
      </DisclosureSection>
      <AskButton
        variant="outline"
        size="sm"
        className="justify-self-start"
        question={`How do I fix “${issue.title}”?`}
      >
        Ask AI how to fix it
      </AskButton>
    </DisclosureItem>
  );
};

type FilterProps = {
  issues: IssueGroup[];
  value: Category | null;
  onChange: (value: Category | null) => void;
};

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
      <DisclosureList>
        {issues
          .filter((issue) => !category || issue.category === category)
          .map((issue) => (
            <IssueItem key={`${issue.check} ${issue.title}`} issue={issue} />
          ))}
      </DisclosureList>
    </Card>
  );
};

export default IssueList;
