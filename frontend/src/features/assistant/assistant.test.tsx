import { TooltipProvider } from "@/components/ui/tooltip";
import type { Report } from "@/features/audits/audits.service";
import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, type AxiosResponse } from "axios";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import AskButton from "./AskButton";
import type { Conversation, Question } from "./assistant.service";
import AssistantProvider from "./AssistantProvider";
import { getSuggestions } from "./getSuggestions";
import { parseAnswer, parseParts } from "./parseAnswer";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@/components/feedback/showToast", () => ({ showToast: toast }));

const get = vi.spyOn(apiClient, "get");
const post = vi.spyOn(apiClient, "post");
const remove = vi.spyOn(apiClient, "delete");

const report: Report = {
  overallScore: 64,
  categoryScores: [
    { category: "performance", score: 95 },
    { category: "seo", score: 45 },
  ],
  checks: [],
  issues: [
    {
      check: "title",
      category: "seo",
      severity: "high",
      title: "The page has no title",
      description: "",
      recommendation: "",
      url: "https://shop.example.com/",
    },
  ],
  pages: [],
};
const saved: Question = {
  id: "q1",
  question: "What first?",
  answer: "Write a **title**.",
  checks: ["title"],
  followUps: ["What is a title?"],
};
const conversation: Conversation = {
  availability: "available",
  questionsPerDay: 20,
  questionsLeft: 18,
  resetsAt: "2027-01-02T00:00:00.000Z",
  hasPreviousAudit: false,
  questions: [],
};

/** An answer of the API whose events the test sends one by one. */
function createStream() {
  let controller: ReadableStreamDefaultController<Uint8Array>;
  const data = new ReadableStream<Uint8Array>({
    start: (created) => {
      controller = created;
    },
  });
  const encoder = new TextEncoder();
  return {
    response: { data, status: 200 } as AxiosResponse,
    send: (event: object) =>
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)),
    close: () => controller.close(),
  };
}

const show = (details: Partial<Conversation> = {}) => {
  get.mockResolvedValue({ data: { data: { ...conversation, ...details } } });
  render(
    <QueryProvider>
      <TooltipProvider>
        <AssistantProvider auditId="a1" report={report}>
          <AskButton>Ask AI</AskButton>
          <AskButton question="How do I fix it?">Fix it</AskButton>
        </AssistantProvider>
      </TooltipProvider>
    </QueryProvider>,
  );
  return userEvent.setup();
};
const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: "Ask AI" }));
  return within(await screen.findByRole("dialog", { name: "Ask AI" }));
};

beforeEach(() => {
  remove.mockResolvedValue({});
});
afterEach(() => {
  vi.resetAllMocks();
});

it("shows an answer while it is being written", async () => {
  const user = show();
  const stream = createStream();
  post.mockResolvedValue(stream.response);
  const panel = await open(user);

  await user.type(panel.getByLabelText("Your question"), "What first?{Enter}");
  expect(post).toHaveBeenCalledWith(
    "/assistant/a1/questions",
    { question: "What first?" },
    expect.objectContaining({ adapter: "fetch", responseType: "stream" }),
  );
  expect(await panel.findByText("Reading the report")).toBeVisible();

  stream.send({ type: "text", text: "Write a **ti" });
  expect(await panel.findByText("ti")).toBeVisible();
  expect(panel.getByRole("log")).toHaveAttribute("aria-busy", "true");
  expect(panel.queryByText("Reading the report")).not.toBeInTheDocument();

  stream.send({ type: "text", text: "Write a **title**." });
  stream.send({ type: "done", question: saved, questionsLeft: 17 });
  expect(await panel.findByText("17 of 20 left today")).toBeVisible();
  expect(panel.getByText("title").tagName).toBe("STRONG");
  expect(panel.getByText("Page title")).toBeVisible();
  expect(panel.getAllByText("What first?")).toHaveLength(1);

  post.mockResolvedValue(createStream().response);
  await user.click(panel.getByRole("button", { name: "What is a title?" }));
  expect(post).toHaveBeenLastCalledWith(
    "/assistant/a1/questions",
    { question: "What is a title?" },
    expect.anything(),
  );
});

it("offers questions that fit the report", async () => {
  const user = show();
  post.mockResolvedValue(createStream().response);
  const panel = await open(user);
  await user.click(
    panel.getByRole("button", { name: "Why is the SEO score only 45?" }),
  );
  expect(post).toHaveBeenCalledTimes(1);
  expect(
    panel.queryByRole("button", { name: /^Why is the SEO/ }),
  ).not.toBeInTheDocument();

  const perfect = { ...report, issues: [], categoryScores: [] };
  expect(getSuggestions(perfect, true)).toEqual([
    "What changed since the last audit?",
    "Explain this report in simple words",
  ]);
});

it("asks about a problem with one click", async () => {
  const user = show();
  post.mockResolvedValue(createStream().response);
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Fix it" })).toBeEnabled(),
  );
  await user.click(screen.getByRole("button", { name: "Fix it" }));
  const panel = within(await screen.findByRole("dialog"));
  expect(await panel.findByText("How do I fix it?")).toBeVisible();
});

it("stands next to the page on a wide screen, which stays usable", async () => {
  const narrow = window.matchMedia;
  vi.stubGlobal("matchMedia", (query: string) => ({
    ...narrow(query),
    matches: true,
  }));
  const user = show();
  const stream = createStream();
  post.mockResolvedValue(stream.response);
  const panel = await open(user);
  expect(panel.getByLabelText("Your question")).toHaveFocus();

  const button = screen.getByRole("button", { name: "Fix it" });
  await user.click(button);
  expect(post).toHaveBeenCalledTimes(1);
  expect(button).toBeDisabled();
  stream.send({ type: "done", question: saved, questionsLeft: 17 });
  await waitFor(() => expect(button).toBeEnabled());

  await user.click(panel.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Ask AI" })).toHaveFocus(),
  );
  vi.stubGlobal("matchMedia", narrow);
});

it.each([
  ["before the answer", false],
  ["in the middle of it", true],
])("explains a failure %s and asks again", async (_when, hasStarted) => {
  const user = show();
  const failure = {
    success: false,
    code: "AI_UNAVAILABLE",
    message: "The AI is busy.",
  };
  if (hasStarted) {
    const stream = createStream();
    stream.send({ type: "text", text: "Half" });
    stream.send({ type: "error", ...failure });
    post.mockResolvedValue(stream.response);
  } else {
    post.mockRejectedValue(
      new AxiosError("503", undefined, undefined, undefined, {
        status: 503,
        data: failure,
      } as AxiosResponse),
    );
  }
  const panel = await open(user);
  await user.type(panel.getByLabelText("Your question"), "What first?{Enter}");
  expect(await panel.findByRole("alert")).toHaveTextContent("The AI is busy.");

  post.mockResolvedValue(createStream().response);
  await user.click(panel.getByRole("button", { name: "Try again" }));
  expect(post).toHaveBeenLastCalledWith(
    "/assistant/a1/questions",
    { question: "What first?" },
    expect.anything(),
  );
  expect(panel.getAllByText("What first?")).toHaveLength(1);
  expect(panel.queryByRole("alert")).not.toBeInTheDocument();
});

it("reports an answer that ends without its last part", async () => {
  const user = show();
  const stream = createStream();
  stream.send({ type: "text", text: "Half" });
  stream.close();
  post.mockResolvedValue(stream.response);
  const panel = await open(user);
  await user.type(panel.getByLabelText("Your question"), "What first?{Enter}");
  expect(await panel.findByRole("alert")).toBeVisible();
});

it("says when the next question is possible", async () => {
  const panel = await open(show({ questionsLeft: 0, questions: [saved] }));
  expect(await panel.findByText(/all 20 questions of today/)).toBeVisible();
  expect(panel.getByText("What first?")).toBeVisible();
  expect(panel.queryByRole("textbox")).not.toBeInTheDocument();
  expect(panel.queryByText("Ask next")).not.toBeInTheDocument();
});

it("leads to the plans if the plan has no questions", async () => {
  const user = show({
    availability: "not_in_plan",
    questionsPerDay: 0,
    questionsLeft: 0,
  });
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Fix it" })).toBeEnabled(),
  );
  await user.click(screen.getByRole("button", { name: "Fix it" }));
  expect(
    await screen.findByRole("link", { name: "Compare plans" }),
  ).toHaveAttribute("href", "/dashboard/billing");
  expect(screen.getByText("What should I fix first, and why?")).toBeVisible();
  expect(post).not.toHaveBeenCalled();
});

it("is hidden when no AI is configured", async () => {
  show({ availability: "not_configured" });
  await waitFor(() =>
    expect(screen.queryByRole("button")).not.toBeInTheDocument(),
  );
});

it("starts over after a confirmation", async () => {
  const user = show({ questions: [saved] });
  const panel = await open(user);
  await user.click(await panel.findByRole("button", { name: "Start over" }));
  await user.click(
    await screen.findByRole("button", { name: "Delete and start over" }),
  );
  expect(remove).toHaveBeenCalledWith("/assistant/a1");
  expect(await screen.findByText("What do you want to know?")).toBeVisible();
  expect(screen.queryByText("What first?")).not.toBeInTheDocument();
});

it("shows an answer as text, whatever it contains", async () => {
  const answer =
    '<img src=x onerror="alert(1)"> [link](javascript:alert(1))\n\n```\n<script>x</script>\n```';
  const panel = await open(show({ questions: [{ ...saved, answer }] }));
  expect(await panel.findByText(/onerror/)).toBeVisible();
  expect(panel.getByText("<script>x</script>")).toBeVisible();
  expect(panel.queryByRole("img")).not.toBeInTheDocument();
  expect(panel.queryByRole("link")).not.toBeInTheDocument();
});

it("shows code inside bold text", async () => {
  const answer = "- **Open `/about`** first";
  const panel = await open(show({ questions: [{ ...saved, answer }] }));
  expect((await panel.findByText("/about")).tagName).toBe("CODE");
  expect(panel.queryByText(/`/)).not.toBeInTheDocument();
});

it("splits an answer into paragraphs, lists and code", () => {
  const answer = [
    "First line",
    "second line",
    "",
    "- **One**",
    "",
    "* Two",
    "  goes on",
    "1. Open it",
    "```html",
    "- not a list",
    "",
    "<b>",
    "```",
    "2. Save it",
  ].join("\n");
  expect(parseAnswer(answer)).toEqual([
    { type: "paragraph", text: "First line\nsecond line" },
    { type: "list", start: null, items: ["**One**", "Two goes on"] },
    { type: "list", start: 1, items: ["Open it"] },
    { type: "code", text: "- not a list\n\n<b>" },
    { type: "list", start: 2, items: ["Save it"] },
  ]);
  expect(parseParts("A **b** `c` d **e")).toEqual([
    { type: "text", text: "A " },
    { type: "bold", text: "b" },
    { type: "text", text: " " },
    { type: "code", text: "c" },
    { type: "text", text: " d " },
    { type: "bold", text: "e" },
  ]);
});
