import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AiError,
  type AiProvider,
  type AiRequest,
} from "../src/integrations/ai/ai-provider.js";
import { AuditReportModel } from "../src/modules/audits/audit-report.model.js";
import { executeRun } from "../src/modules/audits/execute-run.js";
import { startRun } from "../src/modules/audits/start-run.js";
import {
  generateRecommendations,
  recoverRecommendations,
} from "../src/modules/recommendations/generate.js";
import { RecommendationSetModel } from "../src/modules/recommendations/recommendation.model.js";
import type { PublicRecommendations } from "../src/modules/recommendations/recommendation.service.js";
import type { PlanId } from "../src/modules/subscriptions/plans.js";
import { WebsiteModel } from "../src/modules/websites/website.model.js";
import {
  ORIGIN,
  post,
  setPlan,
  signUpWithPlan,
  useDatabase,
} from "./helpers/api.js";
import { useSite } from "./helpers/site.js";

const ai = vi.hoisted(() => ({
  provider: undefined as AiProvider | undefined,
}));
vi.mock("../src/integrations/ai/index.js", () => ({
  get aiProvider() {
    return ai.provider;
  },
}));
vi.mock(
  "../src/modules/audits/engine/network-guard.js",
  async () => (await import("./helpers/site.js")).openGuard,
);
// Another process would not know the replaced guard. crawl-isolated.test.ts covers it.
vi.mock("../src/modules/audits/engine/crawl-isolated.js", async () => ({
  crawlIsolated: (await import("../src/modules/audits/engine/crawl.js"))
    .crawlSite,
}));

useDatabase();
const site = useSite();
const generate = vi.fn<AiProvider["generate"]>();
const provider: AiProvider = { name: "test", generate, stream: vi.fn() };

const titleFix = (text = "Shoes for every day | Shop") => ({
  page: site.url("/"),
  kind: "title",
  text,
});
const item = (details: object = {}) => ({
  title: "Give the home page a title",
  category: "seo",
  priority: "high",
  effort: "small",
  // Everything that the audit finds on this website.
  checks: [
    "title",
    "meta-description",
    "main-heading",
    "structured-data",
    "robots-txt",
    "sitemap",
    "internal-links",
    "https",
  ],
  problem: "The home page has no title.",
  explanation: "Search results show an invented one.",
  suggestedImprovement: "Say what you sell and where.",
  steps: ["Open the template.", "Add the title."],
  expectedBenefit: "People see what the page is about.",
  affectedPage: site.url("/"),
  fixes: [titleFix()],
  ...details,
});
const output = (...recommendations: unknown[]) => ({
  output: { summary: "A shop for shoes.", recommendations },
  model: "test-model",
  inputTokens: 500,
  outputTokens: 200,
});
const answerWith = (...recommendations: unknown[]) =>
  generate.mockResolvedValue(output(...recommendations));

beforeEach(() => {
  site.serve({ "/": "<p>Shop</p>" });
  ai.provider = provider;
  generate.mockReset();
  answerWith(item());
});

/** A website with one completed audit. */
async function setUp(plan: PlanId = "pro") {
  const { client, userId } = await signUpWithPlan(
    plan === "free" ? undefined : plan,
  );
  const website = await WebsiteModel.create({
    userId,
    name: "Shop",
    url: site.url(),
    urlKey: randomUUID(),
    auditIntervalMinutes: 1440,
  });
  const audit = async () => {
    const run = await startRun(website, "manual");
    if (!run) throw new Error("The website already has an active run");
    await executeRun(run.id, 1);
    return run.id;
  };
  const auditId = await audit();
  const path = `/recommendations/${auditId}`;
  const findSet = (id = auditId) =>
    RecommendationSetModel.findOne({ auditRunId: id });
  return {
    client,
    userId,
    website,
    audit,
    auditId,
    path,
    findSet,
    request: () => post(path, {}, client),
    read: async () =>
      (
        (await client.get(`/api/v1${path}`)).body as {
          data: PublicRecommendations;
        }
      ).data,
    attempt: async (attempt: number, id = auditId) =>
      generateRecommendations((await findSet(id).orFail()).id, attempt),
  };
}

const codeOf = (response: { body: unknown }) =>
  (response.body as { code: string }).code;
const jobsOf = (setId: string) =>
  mongoose.connection
    .collection("agendaJobs")
    .find({ "data.setId": setId })
    .toArray();

describe("after an audit", () => {
  it("writes recommendations on a plan that includes them", async () => {
    const { read, attempt, findSet } = await setUp();
    expect(await read()).toMatchObject({
      availability: "available",
      status: "pending",
      retryAt: null,
    });
    expect(await jobsOf((await findSet().orFail()).id)).toHaveLength(1);

    await attempt(1);
    expect(await read()).toMatchObject({
      status: "completed",
      summary: "A shop for shoes.",
      items: [
        {
          title: "Give the home page a title",
          steps: ["Open the template.", "Add the title."],
          fixes: [{ kind: "title", after: "Shoes for every day | Shop" }],
          isDone: false,
        },
      ],
    });
    expect(await findSet()).toMatchObject({
      provider: "test",
      modelName: "test-model",
      inputTokens: 500,
      outputTokens: 200,
    });
  });

  it("asks nothing on the Free plan", async () => {
    const { findSet, read } = await setUp("free");
    expect(await findSet()).toBeNull();
    expect(await read()).toMatchObject({
      availability: "not_in_plan",
      status: null,
      items: [],
    });
  });

  it("sends what the page is about and never HTML", async () => {
    site.serve({
      "/": '<title>Shoes</title><meta name="description" content="Good shoes"><h1>Our shoes</h1><p class="intro">Sewn by hand</p><script>secret()</script>',
    });
    const { attempt } = await setUp();
    await attempt(1);
    const { input, schema } = generate.mock.calls[0]?.[0] as AiRequest;
    expect(JSON.parse(input)).toMatchObject({
      pages: [
        {
          url: site.url("/"),
          title: "Shoes",
          description: "Good shoes",
          headings: ["H1 Our shoes"],
          text: "Our shoes Sewn by hand",
        },
      ],
    });
    expect(input).not.toMatch(/secret|intro/);
    expect(JSON.stringify(schema)).toContain("meta-description");
  });

  it("also works for a report from before page texts were kept", async () => {
    const { attempt, auditId, read } = await setUp();
    await AuditReportModel.updateOne(
      { auditRunId: auditId },
      { $unset: { pageSummaries: 1 } },
    );
    await attempt(1);
    expect((await read()).status).toBe("completed");
  });

  it("does not ask again about a website that did not change", async () => {
    const { attempt, audit, findSet } = await setUp();
    await attempt(1);
    const nextAuditId = await audit();
    await attempt(1, nextAuditId);
    expect(generate).toHaveBeenCalledTimes(1);
    expect(await findSet(nextAuditId)).toMatchObject({
      status: "completed",
      summary: "A shop for shoes.",
      items: [{ title: item().title, isDone: false }],
    });

    site.serve({ "/": "<title>Shop</title>" });
    await attempt(1, await audit());
    expect(generate).toHaveBeenCalledTimes(2);
  });
});

describe("an answer", () => {
  it("loses the recommendations that break the rules", async () => {
    answerWith(
      item({ affectedPage: "https://made-up.example.com/" }),
      item({ priority: "urgent" }),
      item({ title: "" }),
      item({ title: "The good one" }),
    );
    const { attempt, read } = await setUp();
    await attempt(1);
    expect((await read()).items.map(({ title }) => title)).toEqual([
      "The good one",
    ]);
  });

  it("is corrected once by the AI if our checks find a mistake", async () => {
    generate.mockResolvedValueOnce(
      output(
        item({ fixes: [titleFix("Shoes"), titleFix("[Your title] here")] }),
      ),
    );
    const { attempt, read, findSet } = await setUp();
    await attempt(1);

    const { input } = generate.mock.calls[1]?.[0] as AiRequest;
    expect(input).toContain("has 5 characters instead of 10 to 60");
    expect(input).toContain("contains a placeholder");
    expect((await read()).items[0]?.fixes).toHaveLength(1);
    expect(await findSet()).toMatchObject({
      inputTokens: 1_000,
      outputTokens: 400,
    });
  });

  it("is used without its mistakes if the correction does not arrive", async () => {
    generate
      .mockResolvedValueOnce(
        output(item({ fixes: [titleFix(), titleFix("Shoes")] })),
      )
      .mockRejectedValueOnce(new AiError("busy", true));
    const { attempt, read } = await setUp();
    await attempt(1);
    const { status, items } = await read();
    expect(status).toBe("completed");
    expect(items[0]?.fixes.map(({ after }) => after)).toEqual([
      titleFix().text,
    ]);
  });

  it("must cover every problem, and counts each of them once", async () => {
    answerWith(
      item({ checks: ["title"] }),
      item({ checks: ["title"], fixes: [] }),
    );
    const { attempt, read } = await setUp();
    await attempt(1);
    const { input } = generate.mock.calls[1]?.[0] as AiRequest;
    expect(input).toMatch(/No recommendation solves these problems: .*sitemap/);

    const { items, scoreGain } = await read();
    expect(items[0]?.scoreGain).toBeGreaterThan(0);
    expect(items[1]?.scoreGain).toBe(0);
    expect(scoreGain).toBe(items[0]?.scoreGain);
  });

  it("gets a second chance and no third if it cannot be used", async () => {
    answerWith();
    const { attempt, read } = await setUp();
    await attempt(1);
    const waiting = await read();
    expect(waiting.status).toBe("pending");
    expect(waiting.retryAt).not.toBeNull();
    await attempt(2);
    expect(await read()).toMatchObject({ status: "failed", retryAt: null });
  });
});

describe("a problem with the service", () => {
  it("is tried again after the time the service asks for, three times at most", async () => {
    generate.mockRejectedValue(new AiError("busy", true, 10 * 60_000));
    const { attempt, read, client, auditId } = await setUp();
    await attempt(1);
    const { retryAt, failureReason } = await read();
    expect(new Date(retryAt ?? 0).getTime()).toBeGreaterThan(
      Date.now() + 9 * 60_000,
    );
    expect(failureReason).toMatch(/busy/);

    await attempt(2);
    await attempt(3);
    expect((await read()).status).toBe("failed");
    expect((await client.get(`/api/v1/audits/${auditId}`)).body).toMatchObject({
      data: { status: "completed" },
    });
  });

  it("ends at once if the key is wrong, without telling the user details", async () => {
    generate.mockRejectedValue(new AiError("API key not valid", false));
    const { attempt, read } = await setUp();
    await attempt(1);
    expect(await read()).toMatchObject({
      status: "failed",
      failureReason: "Something went wrong on our side.",
    });
  });

  it("can be retried by the user, and only after a failure", async () => {
    generate.mockRejectedValueOnce(new AiError("no", false));
    const { attempt, request, read } = await setUp();
    expect(codeOf(await request())).toBe("RECOMMENDATIONS_EXIST");
    await attempt(1);

    const responses = await Promise.all([request(), request()]);
    expect(responses.map(({ status }) => status).sort()).toEqual([202, 409]);
    await attempt(1);
    expect((await read()).status).toBe("completed");
    expect(codeOf(await request())).toBe("RECOMMENDATIONS_EXIST");
  });

  it("does not lose work whose worker stopped", async () => {
    const { findSet } = await setUp();
    const set = await findSet().orFail();
    await set.updateOne({
      status: "processing",
      attempts: 1,
      startedAt: new Date(0),
    });
    await recoverRecommendations();
    expect(await findSet()).toMatchObject({ status: "pending", attempts: 1 });
  });
});

describe("working with the list", () => {
  const mark = (
    path: string,
    client: Awaited<ReturnType<typeof setUp>>["client"],
    isDone: unknown,
  ) => client.patch(`/api/v1${path}`).set("Origin", ORIGIN).send({ isDone });

  it("marks what is done, for the owner only", async () => {
    const { client, path, attempt, read } = await setUp();
    await attempt(1);
    const itemPath = `${path}/items/${(await read()).items[0]?.id}`;

    expect((await mark(itemPath, client, true)).status).toBe(200);
    expect((await read()).items[0]?.isDone).toBe(true);
    expect((await mark(itemPath, client, "yes")).status).toBe(422);
    const unknownPath = `${path}/items/${new mongoose.Types.ObjectId().toString()}`;
    expect((await mark(unknownPath, client, true)).status).toBe(404);

    const stranger = await signUpWithPlan("pro");
    expect((await mark(itemPath, stranger.client, false)).status).toBe(404);
    expect((await read()).items[0]?.isDone).toBe(true);
  });

  it("starts unmarked when the next audit still finds the problems", async () => {
    const { client, path, attempt, read, audit, findSet } = await setUp();
    await attempt(1);
    await mark(`${path}/items/${(await read()).items[0]?.id}`, client, true);
    const nextAuditId = await audit();
    await attempt(1, nextAuditId);
    expect((await findSet(nextAuditId).orFail()).items[0]?.isDone).toBe(false);
  });

  it("can be written again in other words, three times", async () => {
    const { client, path, attempt, read } = await setUp();
    const rewrite = () => post(`${path}/rewrite`, {}, client);
    expect(codeOf(await rewrite())).toBe("REWRITE_NOT_ALLOWED");
    await attempt(1);

    const responses = await Promise.all([rewrite(), rewrite()]);
    expect(responses.map(({ status }) => status).sort()).toEqual([202, 409]);
    // The first version stays readable until the second one is ready.
    expect(await read()).toMatchObject({
      status: "pending",
      rewritesLeft: 2,
      items: [{ title: item().title }],
    });

    answerWith(item({ title: "Name the home page" }));
    await attempt(1);
    const { input } = generate.mock.lastCall?.[0] as AiRequest;
    expect(input).toContain("another version");
    expect(input).toContain(titleFix().text);
    expect(await read()).toMatchObject({
      status: "completed",
      items: [{ title: "Name the home page" }],
    });

    await rewrite();
    await attempt(1);
    await rewrite();
    await attempt(1);
    expect(codeOf(await rewrite())).toBe("REWRITE_NOT_ALLOWED");
  });
});

describe("access", () => {
  it("is refused on Free and given after an upgrade", async () => {
    ai.provider = undefined;
    const { userId, findSet, request, read, attempt } = await setUp();
    expect(await findSet()).toBeNull();
    expect((await read()).availability).toBe("not_configured");
    expect(codeOf(await request())).toBe("AI_UNAVAILABLE");

    ai.provider = provider;
    await setPlan(userId);
    expect((await read()).availability).toBe("not_in_plan");
    expect(codeOf(await request())).toBe("PLAN_LIMIT_REACHED");

    await setPlan(userId, "pro");
    expect((await request()).status).toBe(202);
    await attempt(1);
    await setPlan(userId);
    expect(await read()).toMatchObject({
      availability: "not_in_plan",
      items: [{ title: item().title }],
    });
  });

  it("is limited to the owner", async () => {
    const { path } = await setUp();
    const { client } = await signUpWithPlan("pro");
    expect((await client.get(`/api/v1${path}`)).status).toBe(404);
    expect((await post(path, {}, client)).status).toBe(404);
    expect((await post(path)).status).toBe(401);
  });

  it("ends with the website", async () => {
    const { client, website, findSet } = await setUp();
    await client
      .delete(`/api/v1/websites/${website.id}`)
      .set("Origin", ORIGIN)
      .expect(200);
    expect(await findSet()).toBeNull();
  });
});
