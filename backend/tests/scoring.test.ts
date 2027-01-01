import { expect, it } from "vitest";
import type {
  CrawledPage,
  CrawledSite,
} from "../src/modules/audits/engine/crawl.js";
import type { PageContent } from "../src/modules/audits/engine/parse-page.js";
import {
  getScoreGain,
  scoreSite,
} from "../src/modules/audits/engine/score-site.js";

const content: PageContent = {
  title: "Handmade shoes from Jaipur",
  description:
    "Leather shoes, sewn by hand in Jaipur and delivered to your door in a week.",
  headingLevels: [1, 2, 3, 2],
  imageCount: 4,
  imagesWithoutAlt: 0,
  hasStructuredData: true,
  hrefs: [],
  summary: { headings: [], text: "", imagesWithoutAlt: [] },
};
const page = (
  changes: Partial<PageContent> = {},
  details: Partial<CrawledPage> = {},
): CrawledPage => ({
  url: "https://a.com/",
  status: 200,
  responseTimeMs: 200,
  sizeBytes: 40_000,
  content: { ...content, ...changes },
  ...details,
});
const score = (details: Partial<CrawledSite> = {}) =>
  scoreSite({
    isHttps: true,
    hasRobotsTxt: true,
    hasSitemap: true,
    internalLinkCount: 8,
    pages: [page()],
    ...details,
  });
const categoryOf = (result: ReturnType<typeof score>, name: string) =>
  result.categoryScores.find(({ category }) => category === name)?.score;

it("gives 100 points and no issues to a website without problems", () => {
  expect(score()).toMatchObject({ overallScore: 100, issues: [] });
});

it("follows the documented weights", () => {
  // SEO: the sitemap is 1 of 11 parts. Technical: HTTPS is 1 of 2.
  const result = score({ hasSitemap: false, isHttps: false });
  expect(categoryOf(result, "seo")).toBe(91);
  expect(categoryOf(result, "technical")).toBe(50);
  expect(result.overallScore).toBe(86);
});

it("averages a check over the pages and names the page with the problem", () => {
  const result = score({
    pages: [page(), page({ title: "" }, { url: "https://a.com/b" })],
  });
  expect(result.checks.find(({ id }) => id === "title")?.score).toBe(50);
  expect(result.issues).toEqual([
    expect.objectContaining({
      check: "title",
      category: "seo",
      severity: "high",
      url: "https://a.com/b",
    }),
  ]);
});

it("leaves out what could not be checked", () => {
  const result = score({
    pages: [page({ imageCount: 0, headingLevels: [] }, {})],
  });
  expect(categoryOf(result, "accessibility")).toBeUndefined();
  expect(result.checks.some(({ id }) => id === "image-alt")).toBe(false);
});

it("counts a page that cannot be opened only as a broken page", () => {
  const broken = { url: "https://a.com/gone", status: 404 };
  const result = score({ pages: [page(), broken] });
  expect(result.issues.map(({ check }) => check)).toEqual(["http-status"]);
  expect(categoryOf(result, "technical")).toBe(75);
});

it("lists the most urgent issues first", () => {
  const { issues } = score({
    isHttps: false,
    hasRobotsTxt: false,
    pages: [page({ title: "", description: "" })],
  });
  expect(issues.map(({ severity }) => severity)).toEqual([
    "critical",
    "high",
    "medium",
    "low",
  ]);
});

it.each([
  ["a short title", { title: "Shoes" }, "title", 50],
  ["two main headings", { headingLevels: [1, 1] }, "main-heading", 50],
  ["a skipped level", { headingLevels: [1, 3] }, "heading-order", 0],
  ["one image of four without text", { imagesWithoutAlt: 1 }, "image-alt", 75],
])("explains %s", (_name, changes, check, expected) => {
  const result = score({ pages: [page(changes)] });
  expect(result.checks.find(({ id }) => id === check)?.score).toBe(expected);
  expect(result.issues.map((issue) => issue.check)).toEqual([check]);
});

it("says how many points the solved problems would give", () => {
  const { checks, overallScore } = score({
    hasSitemap: false,
    isHttps: false,
  });
  expect(getScoreGain(checks, [])).toBe(0);
  expect(getScoreGain(checks, ["https"])).toBe(10);
  expect(getScoreGain(checks, ["https", "sitemap"])).toBe(100 - overallScore);
});
