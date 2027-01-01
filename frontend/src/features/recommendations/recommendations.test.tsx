import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Report } from "@/features/audits/audits.service";
import { afterEach, expect, it, vi } from "vitest";
import type {
  Fix,
  Recommendation,
  Recommendations,
} from "./recommendations.service";
import RecommendationsCard from "./RecommendationsCard";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@/components/feedback/showToast", () => ({ showToast: toast }));

const get = vi.spyOn(apiClient, "get");
const post = vi.spyOn(apiClient, "post");
const patch = vi.spyOn(apiClient, "patch");

afterEach(() => {
  vi.resetAllMocks();
});

const fix: Fix = {
  page: "https://shop.example.com/",
  kind: "title",
  before: "Home",
  after: "<b>Shoes</b> for every day",
};
const report: Report = {
  overallScore: 64,
  categoryScores: [],
  checks: [],
  issues: [],
  pages: [
    {
      url: fix.page,
      status: 200,
      responseTimeMs: 100,
      sizeBytes: 1_000,
      title: "Home",
      description: "",
    },
  ],
};
const item: Recommendation = {
  id: "i1",
  title: "Give the home page a title",
  category: "seo",
  priority: "high",
  problem: "There is no title.",
  explanation: "Search results show an invented one.",
  suggestedImprovement: "Say what you sell.",
  effort: "small",
  steps: ["Open the template.", "Add the title."],
  fixes: [fix],
  isDone: false,
  scoreGain: 12,
  expectedBenefit: "People see what the page is about.",
  affectedPage: "https://shop.example.com/",
};
const nothing: Recommendations = {
  availability: "available",
  status: null,
  failureReason: null,
  retryAt: null,
  rewritesLeft: 3,
  summary: null,
  scoreGain: 0,
  items: [],
};

const show = (details: Partial<Recommendations>) => {
  get.mockResolvedValue({ data: { data: { ...nothing, ...details } } });
  return render(
    <QueryProvider>
      <RecommendationsCard auditId="a1" report={report} />
    </QueryProvider>,
  );
};

it("shows the plan as text, with its points and the texts to copy", async () => {
  const user = userEvent.setup();
  show({
    status: "completed",
    summary: "A shop for shoes.",
    scoreGain: 26,
    items: [item, { ...item, id: "i2", title: "Second", fixes: [] }],
  });

  expect(await screen.findByText("A shop for shoes.")).toBeVisible();
  expect(screen.getByText("90")).toBeVisible();
  expect(screen.getAllByText("+12 points")).toHaveLength(2);
  // Found as text, so the element of the answer was not added to the page.
  expect(screen.getByText(fix.after)).toBeInTheDocument();
  expect(screen.getByText("4 characters")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /Copy Page title/ }));
  expect(await navigator.clipboard.readText()).toBe(fix.after);
  expect(toast).toHaveBeenCalledWith("success", "Copied");

  await user.click(screen.getByRole("button", { name: "Copy all" }));
  const plan = await navigator.clipboard.readText();
  expect(plan).toContain("## 1. Give the home page a title");
  expect(plan).toContain("- [ ] Open the template.");
  expect(plan).toContain(`> ${fix.after}`);
});

it("shows two texts first and the others on request", async () => {
  const fixes = ["One", "Two", "Three"].map((after) => ({ ...fix, after }));
  show({ status: "completed", items: [{ ...item, fixes }] });
  await userEvent.click(
    await screen.findByRole("button", { name: "Show 1 more" }),
  );
  expect(screen.getByText("Three")).toBeInTheDocument();
});

it("marks what is done at once, and goes back if it cannot be saved", async () => {
  show({ status: "completed", items: [item] });
  const box = await screen.findByRole("checkbox", { name: /^Done: Give/ });
  patch.mockResolvedValue({});
  await userEvent.click(box);
  expect(box).toBeChecked();
  expect(screen.getByText("1 of 1 done")).toBeInTheDocument();
  expect(patch).toHaveBeenCalledWith("/recommendations/a1/items/i1", {
    isDone: true,
  });

  get.mockResolvedValue({
    data: {
      data: {
        ...nothing,
        status: "completed",
        items: [{ ...item, isDone: true }],
      },
    },
  });
  patch.mockRejectedValue(new Error("offline"));
  await userEvent.click(box);
  await vi.waitFor(() => expect(box).toBeChecked());
  expect(toast).toHaveBeenCalledWith("error", expect.any(String));
});

it("writes another version after a question, and keeps this one until then", async () => {
  show({ status: "completed", items: [item] });
  post.mockResolvedValue({
    data: { data: { ...nothing, status: "pending", items: [item] } },
  });
  await userEvent.click(
    await screen.findByRole("button", { name: "Write again" }),
  );
  expect(post).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Write again" }));
  expect(post).toHaveBeenCalledWith("/recommendations/a1/rewrite");

  expect(
    await screen.findByText(/Another version is being written/),
  ).toBeInTheDocument();
  expect(screen.getByText(item.title)).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { hidden: true })).toBeDisabled();
});

it("has no other version to offer on a plan without AI or after the limit", async () => {
  const first = show({ status: "completed", items: [item], rewritesLeft: 0 });
  await screen.findByText(item.title);
  expect(screen.queryByRole("button", { name: "Write again" })).toBeNull();
  first.unmount();
  show({ status: "failed", items: [item], availability: "not_in_plan" });
  await screen.findByText(/could not be written/);
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
});

it("keeps earlier recommendations readable after the plan has ended", async () => {
  show({ availability: "not_in_plan", status: "completed", items: [item] });
  expect(await screen.findByText(item.title)).toBeInTheDocument();
});

it("says that they are being written, or when the next attempt starts", async () => {
  const first = show({ status: "processing" });
  expect(
    await screen.findByText(/writes a plan. This takes/),
  ).toBeInTheDocument();
  first.unmount();

  show({
    status: "pending",
    failureReason: "The AI service is busy.",
    retryAt: "2027-01-01T10:00:00.000Z",
  });
  expect(
    await screen.findByText(/is busy. The next attempt starts at/),
  ).toBeInTheDocument();
});

it.each([
  ["Try again", { status: "failed", failureReason: "No luck." }],
  ["Write them", {}],
] as const)("offers to start: %s", async (label, details) => {
  show(details);
  post.mockResolvedValue({ data: { data: { ...nothing, status: "pending" } } });
  await userEvent.click(await screen.findByRole("button", { name: label }));
  expect(post).toHaveBeenCalledWith("/recommendations/a1");
  expect(
    await screen.findByText(/writes a plan. This takes/),
  ).toBeInTheDocument();
});

it("leads to the plans on a plan without AI", async () => {
  show({ availability: "not_in_plan" });
  expect(
    await screen.findByRole("link", { name: "Compare plans" }),
  ).toHaveAttribute("href", "/dashboard/billing");
});

it("stays away while the AI is not set up", async () => {
  const { container } = show({ availability: "not_configured" });
  await vi.waitFor(() => expect(container).toBeEmptyDOMElement());
});
