import {
  CATEGORIES,
  type Category,
  type Finding,
  PAGE_CHECKS,
  type Problem,
  SEVERITIES,
  SITE_CHECKS,
} from "./checks.js";
import type { CrawledSite } from "./crawl.js";

/** Raise this when a check, a limit or a weight changes. Reports remember it. */
export const SCORING_VERSION = 1;

const CATEGORY_WEIGHTS: Record<Category, number> = {
  seo: 40,
  performance: 20,
  accessibility: 20,
  technical: 20,
};

export type CheckResult = {
  id: string;
  category: Category;
  weight: number;
  /** From 0 to 100, averaged over the pages. */
  score: number;
};
export type Issue = Problem & {
  check: string;
  category: Category;
  url: string;
};

export type SiteScore = {
  overallScore: number;
  /** Without the categories in which nothing could be checked. */
  categoryScores: { category: Category; score: number }[];
  checks: CheckResult[];
  /** The most urgent first. */
  issues: Issue[];
};

const average = (items: { score: number; weight: number }[]): number => {
  const total = items.reduce((sum, { weight }) => sum + weight, 0);
  return (
    items.reduce((sum, { score, weight }) => sum + score * weight, 0) / total
  );
};

/** Takes the place of each category and its weight from the checks that could be run. */
const scoreCategories = (checks: CheckResult[]) =>
  CATEGORIES.flatMap((category) => {
    const own = checks.filter((check) => check.category === category);
    if (own.length === 0) return [];
    return [
      { category, score: average(own), weight: CATEGORY_WEIGHTS[category] },
    ];
  });

/** How many points the overall score would gain if these checks had no problems. */
export function getScoreGain(checks: CheckResult[], solved: string[]): number {
  const after = checks.map((check) =>
    solved.includes(check.id) ? { ...check, score: 100 } : check,
  );
  return Math.round(
    average(scoreCategories(after)) - average(scoreCategories(checks)),
  );
}

/** Turns what the crawler saw into scores that can be followed line by line. */
export function scoreSite(site: CrawledSite): SiteScore {
  const homeUrl = site.pages[0]?.url ?? "";
  const results = [
    ...SITE_CHECKS.map((check) => ({
      check,
      findings: [{ url: homeUrl, finding: check.run(site) }],
    })),
    ...PAGE_CHECKS.map((check) => ({
      check,
      findings: site.pages.flatMap((page) => {
        const finding = check.run(page);
        return finding ? [{ url: page.url, finding }] : [];
      }),
    })),
    // What could not be checked is left out. It is not a failure.
  ].filter(({ findings }) => findings.length > 0);

  const checks = results.map(({ check, findings }) => ({
    id: check.id,
    category: check.category,
    weight: check.weight,
    score:
      100 *
      average(
        findings.map(({ finding }) => ({ score: finding.score, weight: 1 })),
      ),
  }));
  const categories = scoreCategories(checks);

  const issues = results.flatMap(({ check, findings }) =>
    findings.flatMap(({ url, finding }) =>
      hasProblem(finding)
        ? [
            {
              ...finding.problem,
              check: check.id,
              category: check.category,
              url,
            },
          ]
        : [],
    ),
  );

  return {
    overallScore: Math.round(average(categories)),
    categoryScores: categories.map(({ category, score }) => ({
      category,
      score: Math.round(score),
    })),
    checks: checks.map((check) => ({
      ...check,
      score: Math.round(check.score),
    })),
    issues: issues.sort(
      (a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity),
    ),
  };
}

const hasProblem = (
  finding: Finding,
): finding is Extract<Finding, { problem: Problem }> => "problem" in finding;
