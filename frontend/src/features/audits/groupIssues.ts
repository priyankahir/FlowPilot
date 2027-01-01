import type { Issue } from "./audits.service";

export type IssueGroup = Omit<Issue, "url" | "description"> & {
  places: Pick<Issue, "url" | "description">[];
};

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
