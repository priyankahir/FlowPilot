import type { DetailedReport } from "./audit.service.js";

const MAX_ISSUES = 15;
const MAX_TEXT_LENGTH = 300;

type Issue = DetailedReport["issues"][number];

/** The same problem on several pages is one entry with all of them. */
function groupIssues(issues: Issue[]) {
  const groups = new Map<string, Omit<Issue, "url"> & { pages: string[] }>();
  for (const { url, ...issue } of issues) {
    const key = `${issue.check} ${issue.title}`;
    const group = groups.get(key) ?? { ...issue, pages: [] };
    group.pages.push(url);
    groups.set(key, group);
  }
  return [...groups.values()].slice(0, MAX_ISSUES);
}

/** What an AI gets to know about a report. */
export const describeReport = ({
  overallScore,
  categoryScores,
  issues,
  pages,
  pageSummaries,
}: DetailedReport) => ({
  overallScore,
  categoryScores,
  problems: groupIssues(issues),
  pages: pages.map(({ url, title, description }) => {
    const summary = pageSummaries?.find((page) => page.url === url);
    return {
      url,
      title: title?.slice(0, MAX_TEXT_LENGTH),
      description: description?.slice(0, MAX_TEXT_LENGTH),
      language: summary?.language,
      headings: summary?.headings.map(({ level, text }) => `H${level} ${text}`),
      text: summary?.text,
      imagesWithoutAlt: summary?.imagesWithoutAlt,
    };
  }),
});
