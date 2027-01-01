import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import CopyButton from "./CopyButton";
import { FIX_LABELS, isCode } from "./labels";
import type { Fix } from "./recommendations.service";

export type SearchTexts = { title?: string; description?: string };

const getPath = (url: string): string => {
  const { pathname, search } = new URL(url);
  return pathname + search;
};

/** How the page looks in a search engine. The texts of today are cut off as they are there. */
const SearchResult = ({
  page,
  title,
  description,
  isNew,
}: SearchTexts & { page: string; isNew?: boolean }) => (
  <div className="min-w-0">
    <p className="truncate text-xs text-(--text-secondary-strong)">
      {new URL(page).host}
      {getPath(page)
        .split("/")
        .filter(Boolean)
        .map((part) => ` › ${part}`)}
    </p>
    <p
      className={cn(
        "mt-0.5 text-md font-medium text-(--text-link)",
        isNew ? "wrap-anywhere" : "truncate",
      )}
    >
      {title || "Untitled"}
    </p>
    <p
      className={cn(
        "mt-0.5 text-xs text-(--text-secondary-strong)",
        !isNew && "line-clamp-2",
        !description && "italic",
      )}
    >
      {description || "No description. The search engine picks a sentence."}
    </p>
  </div>
);

const Version = ({
  label,
  text,
  isNew,
  children,
}: {
  label: string;
  text?: string;
  isNew?: boolean;
  children: ReactNode;
}) => (
  <div
    className={cn(
      "min-w-0 rounded-lg border px-3.5 py-3",
      isNew
        ? "border-(--success-border) bg-(--success-bg)"
        : "border-(--border-default) bg-(--bg-muted)",
    )}
  >
    <p
      className={cn(
        "mb-2 flex justify-between gap-3 text-xs",
        isNew ? "text-(--success-text)" : "text-(--text-secondary-strong)",
      )}
    >
      <span className="font-semibold">{label}</span>
      <span className="tabular-nums">
        {text ? `${text.length} characters` : "Missing"}
      </span>
    </p>
    {children}
  </div>
);

/** Written by an AI, so everything here is only ever shown as text. */
const Comparison = ({ fix, current }: { fix: Fix; current: SearchTexts }) => {
  const { page, kind, before, after } = fix;
  const isTitle = kind === "title";
  if (isTitle || kind === "meta-description") {
    return (
      <>
        <Version label="Now" text={before}>
          <SearchResult page={page} {...current} />
        </Version>
        <Version label="New" text={after} isNew>
          <SearchResult
            page={page}
            title={isTitle ? after : current.title}
            description={isTitle ? current.description : after}
            isNew
          />
        </Version>
      </>
    );
  }
  return (
    <>
      {before && (
        <Version label="Now" text={before}>
          <p className="wrap-anywhere">{before}</p>
        </Version>
      )}
      <Version label="New" text={after} isNew>
        <p className="wrap-anywhere">{after}</p>
      </Version>
    </>
  );
};

type FixPreviewProps = {
  fix: Fix;
  /** What the search results of the page say today. */
  current: SearchTexts;
};

const FixPreview = ({ fix, current }: FixPreviewProps) => (
  <div className="min-w-0">
    <div className="flex items-center justify-between gap-3">
      <p className="min-w-0 truncate text-xs">
        <span className="font-semibold">{FIX_LABELS[fix.kind]}</span>{" "}
        <span className="text-(--text-secondary)">{getPath(fix.page)}</span>
      </p>
      <CopyButton
        text={fix.after}
        label={`Copy ${FIX_LABELS[fix.kind]} for ${getPath(fix.page)}`}
      />
    </div>
    {isCode(fix) ? (
      <pre
        tabIndex={0}
        aria-label={FIX_LABELS[fix.kind]}
        className="mt-1 max-h-72 overflow-auto rounded-lg border border-(--border-default) bg-(--bg-muted) px-3.5 py-3 font-mono text-xs wrap-anywhere whitespace-pre-wrap"
      >
        {fix.after}
      </pre>
    ) : (
      <div className="@container">
        <div className="mt-1 grid gap-2 @lg:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
          <Comparison fix={fix} current={current} />
        </div>
      </div>
    )}
  </div>
);

export default FixPreview;
