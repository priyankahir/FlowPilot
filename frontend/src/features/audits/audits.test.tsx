import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, type AxiosResponse } from "axios";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import AuditDetails from "./AuditDetails";
import AuditHistory from "./AuditHistory";
import AuditNowButton from "./AuditNowButton";
import type {
  Audit,
  AuditDetails as Details,
  Issue,
  Report,
} from "./audits.service";
import { groupIssues } from "./groupIssues";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@/components/feedback/showToast", () => ({ showToast: toast }));

const get = vi.spyOn(apiClient, "get");
const post = vi.spyOn(apiClient, "post");

afterEach(() => {
  vi.resetAllMocks();
});

const completed: Audit = {
  id: "a1",
  websiteId: "w1",
  trigger: "manual",
  status: "completed",
  attempts: 1,
  overallScore: 72,
  failureReason: null,
  createdAt: "2027-01-01T10:00:00.000Z",
  finishedAt: "2027-01-01T10:00:05.000Z",
  retryAt: null,
};
const pending: Audit = {
  ...completed,
  status: "pending",
  overallScore: null,
  finishedAt: null,
};

const titleIssue: Issue = {
  check: "title",
  category: "seo",
  severity: "high",
  title: "The page has no title",
  description: "Search results need one.",
  recommendation: "Write a title.",
  url: "https://shop.example.com/",
};
const imageIssue: Issue = {
  ...titleIssue,
  check: "image-alt",
  category: "accessibility",
  severity: "medium",
  title: "Images have no alternative text",
  recommendation: "Describe the images.",
};

const report: Report = {
  overallScore: 72,
  categoryScores: [
    { category: "seo", score: 40 },
    { category: "accessibility", score: 95 },
  ],
  checks: [{ id: "title", category: "seo", weight: 3, score: 0 }],
  issues: [
    titleIssue,
    { ...titleIssue, url: "https://shop.example.com/about" },
    imageIssue,
  ],
  pages: [
    {
      url: "https://shop.example.com/",
      status: 200,
      responseTimeMs: 1240,
      sizeBytes: 54_000,
    },
    { url: "https://shop.example.com/about" },
  ],
};
const website = { id: "w1", name: "Shop", url: "https://shop.example.com" };

const serveAudits = (...audits: Audit[]) =>
  get.mockResolvedValue({
    data: {
      data: {
        results: audits,
        page: 1,
        pageSize: 10,
        total: audits.length,
        totalPages: 1,
      },
    },
  });
/** The recommendations on the same page have tests of their own. */
const serveAudit = (audit: Details) =>
  get.mockImplementation(async (url) => ({
    data: {
      data: url.startsWith("/audits/")
        ? audit
        : { availability: "not_configured", status: null, items: [] },
    },
  }));

const apiFailure = (status: number, code: string, message: string) =>
  new AxiosError("failed", undefined, undefined, undefined, {
    status,
    data: { success: false, code, message },
  } as AxiosResponse);

const show = (children: ReactNode) =>
  render(<QueryProvider>{children}</QueryProvider>);

it("lists audits with their state, score and a link to the report", async () => {
  serveAudits({ ...pending, id: "a2", trigger: "scheduled" }, completed);
  show(<AuditHistory websiteId="w1" isPaused={false} />);

  const done = await screen.findByRole("row", { name: /Completed/ });
  expect(within(done).getByText("72")).toBeInTheDocument();
  expect(within(done).getByRole("link")).toHaveAttribute(
    "href",
    "/dashboard/websites/w1/audits/a1",
  );
  expect(screen.getByRole("row", { name: /Schedule Waiting/ })).toBeVisible();
});

it("says what happens next while there are no audits", async () => {
  serveAudits();
  const { unmount } = show(<AuditHistory websiteId="w1" isPaused={false} />);
  expect(await screen.findByText(/starts by itself/)).toBeInTheDocument();
  unmount();

  show(<AuditHistory websiteId="w1" isPaused />);
  expect(await screen.findByText(/Resume this website/)).toBeInTheDocument();
});

it("starts an audit and stays busy while it runs", async () => {
  serveAudits(completed);
  post.mockImplementation(async () => {
    serveAudits(pending);
    return { data: { data: pending } };
  });
  show(<AuditNowButton websiteId="w1" />);

  await userEvent.click(
    await screen.findByRole("button", { name: "Audit now" }),
  );
  expect(post).toHaveBeenCalledWith("/websites/w1/audits");
  expect(toast).toHaveBeenCalledWith("success", "Audit started");
  expect(
    await screen.findByRole("button", { name: "Auditing" }),
  ).toBeDisabled();
});

it("explains why an audit cannot start yet", async () => {
  serveAudits(completed);
  post.mockRejectedValue(
    apiFailure(429, "AUDIT_TOO_SOON", "The next audit can start at 11:00."),
  );
  show(<AuditNowButton websiteId="w1" />);
  await userEvent.click(
    await screen.findByRole("button", { name: "Audit now" }),
  );
  await waitFor(() =>
    expect(toast).toHaveBeenCalledWith(
      "error",
      "The next audit can start at 11:00.",
    ),
  );
});

it("shows the scores, the problems and the pages of a report", async () => {
  serveAudit({ ...completed, website, report });
  show(<AuditDetails auditId="a1" />);

  expect(
    await screen.findByRole("img", { name: "Score 72 of 100: Needs work" }),
  ).toBeInTheDocument();
  expect(screen.getByText(/2 different problems/)).toBeInTheDocument();
  expect(screen.getByText("SEO · on 2 pages")).toBeInTheDocument();
  expect(screen.getByText("Write a title.")).toBeInTheDocument();
  expect(screen.getByText("1.2 s")).toBeInTheDocument();
  expect(screen.getByText("No answer")).toBeInTheDocument();
  expect(screen.getByText(/not a Core Web Vital/)).toBeInTheDocument();
});

it("filters the problems by category", async () => {
  serveAudit({ ...completed, website, report });
  show(<AuditDetails auditId="a1" />);

  const filter = await screen.findByRole("button", { name: /Accessibility/ });
  await userEvent.click(filter);
  expect(filter).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByText(imageIssue.title)).toBeInTheDocument();
  expect(screen.queryByText(titleIssue.title)).not.toBeInTheDocument();
});

it("says that there is nothing to fix", async () => {
  serveAudit({ ...completed, website, report: { ...report, issues: [] } });
  show(<AuditDetails auditId="a1" />);
  expect(await screen.findByText("Nothing to fix")).toBeInTheDocument();
});

it("shows an audit that waits, tries again or failed", async () => {
  serveAudit({ ...pending, website, report: null });
  const waiting = show(<AuditDetails auditId="a1" />);
  expect(await screen.findByText("Waiting for its turn")).toBeInTheDocument();
  waiting.unmount();

  const failureReason = "The website did not answer in time.";
  serveAudit({
    ...pending,
    failureReason,
    retryAt: "2027-01-01T10:01:00.000Z",
    website,
    report: null,
  });
  const retrying = show(<AuditDetails auditId="a1" />);
  expect(await screen.findByText("Trying again soon")).toBeInTheDocument();
  expect(screen.getByText(/did not answer in time/)).toBeInTheDocument();
  retrying.unmount();

  serveAudit({
    ...pending,
    status: "failed",
    failureReason,
    website,
    report: null,
  });
  show(<AuditDetails auditId="a1" />);
  expect(
    await screen.findByText("The website could not be audited"),
  ).toBeInTheDocument();
});

it("handles an audit that does not exist", async () => {
  get.mockRejectedValue(apiFailure(404, "NOT_FOUND", "Audit not found"));
  show(<AuditDetails auditId="nope" />);
  expect(
    await screen.findByRole("heading", { name: "Audit not found" }),
  ).toBeInTheDocument();
});

it("joins the same problem on several pages and keeps the order", () => {
  const groups = groupIssues(report.issues);
  expect(groups.map(({ title, places }) => [title, places.length])).toEqual([
    [titleIssue.title, 2],
    [imageIssue.title, 1],
  ]);
});
