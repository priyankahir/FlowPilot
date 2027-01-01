import type { Issue } from "./audits.service";

export type IssueGroup = Omit<Issue, "url" | "description"> & {
  /** What was found, once for each page. */
  places: Pick<Issue, "url" | "description">[];
};

/** The same problem on several pages becomes one entry. The order stays. */
export function groupIssues(issues: Issue[]): IssueGroup[] {
  const groups = new Map<string, IssueGroup>();
  for (const { url, description, ...problem } of issues) {
    const key = `${problem.check} ${problem.title}`;
    const group = groups.get(key) ?? { ...problem, places: [] };
    group.places.push({ url, description });
    groups.set(key, group);
  }
  return [...groups.values()];
}
