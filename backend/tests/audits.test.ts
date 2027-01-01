import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuditReportModel } from "../src/modules/audits/audit-report.model.js";
import { AuditRunModel } from "../src/modules/audits/audit-run.model.js";
import type {
  AuditDetails,
  PublicRun,
} from "../src/modules/audits/audit.service.js";
import {
  dispatchDueAudits,
  recoverRuns,
} from "../src/modules/audits/dispatch.service.js";
import { executeRun } from "../src/modules/audits/execute-run.js";
import type { PaidPlanId } from "../src/modules/subscriptions/plans.js";
import { UserModel } from "../src/modules/users/user.model.js";
import { WebsiteModel } from "../src/modules/websites/website.model.js";
import {
  ORIGIN,
  post,
  setPlan,
  signUpWithPlan,
  useDatabase,
} from "./helpers/api.js";
import { useSite } from "./helpers/site.js";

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

const HOUR_MS = 60 * 60_000;
const ago = (ms: number) => new Date(Date.now() - ms);
/** Earlier than the websites of other tests, so that a limit of 1 finds this one. */
const LONG_AGO = new Date(0);

beforeEach(() => site.serve({ "/": "<h1>Shop</h1>" }));

/** A user with a website whose address leads to the test site. */
async function setUp(plan?: PaidPlanId, details: object = {}) {
  const { client, userId } = await signUpWithPlan(plan);
  const website = await WebsiteModel.create({
    userId,
    name: "Shop",
    url: site.url(),
    urlKey: randomUUID(),
    auditIntervalMinutes: 1440,
    ...details,
  });
  const websiteId = website.id;
  const path = `/websites/${websiteId}/audits`;
  return {
    client,
    userId,
    websiteId,
    request: () => post(path, {}, client),
    list: () => client.get(`/api/v1${path}`),
    runs: () => AuditRunModel.find({ websiteId }).sort({ createdAt: 1 }),
    website: () => WebsiteModel.findById(websiteId).orFail(),
  };
}

const runOf = (response: { body: unknown }) =>
  (response.body as { data: PublicRun }).data;
const codeOf = (response: { body: unknown }) =>
  (response.body as { code: string }).code;
const jobsOf = (runId: string) =>
  mongoose.connection
    .collection("agendaJobs")
    .find({ "data.runId": runId })
    .toArray();

/** Ends the wait between two attempts. */
const makeDue = (runId: string) =>
  AuditRunModel.updateOne({ _id: runId }, { dueAt: new Date() });

describe("a requested audit", () => {
  it("is answered at once and leads to a report", async () => {
    const { client, request, list, website } = await setUp();
    const response = await request();
    expect(response.status).toBe(202);
    const run = runOf(response);
    expect(run).toMatchObject({ status: "pending", trigger: "manual" });
    expect(await jobsOf(run.id)).toHaveLength(1);

    await executeRun(run.id, 1);
    const details = await client.get(`/api/v1/audits/${run.id}`);
    const { report, ...audit } = (details.body as { data: AuditDetails }).data;
    expect(audit).toMatchObject({
      status: "completed",
      website: { name: "Shop" },
    });
    expect(report?.pages).toHaveLength(1);
    expect(report?.issues[0]).toMatchObject({
      check: "https",
      severity: "critical",
    });
    expect(report?.overallScore).toBe(audit.overallScore);

    expect((await website()).latestScore).toBe(audit.overallScore);
    expect((await list()).body).toMatchObject({
      data: { total: 1, results: [{ id: run.id, status: "completed" }] },
    });
  });

  it("is refused while another one is running, also if both come together", async () => {
    const { request, runs } = await setUp("business");
    const responses = await Promise.all([request(), request(), request()]);
    expect(responses.map(({ status }) => status).sort()).toEqual([
      202, 409, 409,
    ]);
    expect(codeOf(await request())).toBe("AUDIT_RUNNING");
    expect(await runs()).toHaveLength(1);
  });

  it("respects the shortest interval of the plan", async () => {
    const { request, userId, websiteId } = await setUp();
    await executeRun(runOf(await request()).id, 1);
    const tooSoon = await request();
    expect(tooSoon.status).toBe(429);
    expect(codeOf(tooSoon)).toBe("AUDIT_TOO_SOON");

    await AuditRunModel.collection.updateMany(
      { websiteId: new mongoose.Types.ObjectId(websiteId) },
      { $set: { createdAt: ago(2 * HOUR_MS) } },
    );
    expect((await request()).status).toBe(429);
    await setPlan(userId, "pro");
    expect((await request()).status).toBe(202);
  });

  it("is refused for a paused website", async () => {
    const { request } = await setUp("pro", { status: "paused" });
    expect(codeOf(await request())).toBe("WEBSITE_PAUSED");
  });

  it("is hidden from everyone else", async () => {
    const owner = await setUp();
    const run = runOf(await owner.request());
    const { client } = await signUpWithPlan();
    const path = `/websites/${owner.websiteId}/audits`;
    expect((await post(path, {}, client)).status).toBe(404);
    expect((await client.get(`/api/v1${path}`)).status).toBe(404);
    expect((await client.get(`/api/v1/audits/${run.id}`)).status).toBe(404);
  });

  it("gets a high priority on Business", async () => {
    const [pro, business] = await Promise.all([
      setUp("pro"),
      setUp("business"),
    ]);
    const [low] = await jobsOf(runOf(await pro.request()).id);
    const [high] = await jobsOf(runOf(await business.request()).id);
    expect(high?.priority).toBeGreaterThan(low?.priority as number);
  });

  it("disappears with its website", async () => {
    const { client, websiteId, request } = await setUp();
    const { id } = runOf(await request());
    await executeRun(id, 1);
    await client.delete(`/api/v1/websites/${websiteId}`).set("Origin", ORIGIN);
    expect(await AuditRunModel.exists({ websiteId })).toBeNull();
    expect(await AuditReportModel.exists({ websiteId })).toBeNull();
  });
});

describe("the schedule", () => {
  it("starts a due audit once, even with two workers", async () => {
    const { runs, website } = await setUp("pro", { nextAuditAt: LONG_AGO });
    await Promise.all([dispatchDueAudits(1), dispatchDueAudits(1)]);
    const [run, ...others] = await runs();
    expect(others).toHaveLength(0);
    expect(run).toMatchObject({ trigger: "scheduled", status: "pending" });
    const { nextAuditAt } = await website();
    expect(nextAuditAt.getTime()).toBeGreaterThan(Date.now() + 23 * HOUR_MS);
  });

  it("starts nothing for a website that the plan no longer covers", async () => {
    const { userId, runs } = await setUp("pro");
    const second = await WebsiteModel.create({
      userId,
      name: "Blog",
      url: site.url(),
      urlKey: randomUUID(),
      auditIntervalMinutes: 60,
      nextAuditAt: LONG_AGO,
    });
    await setPlan(userId);
    await dispatchDueAudits(1);
    expect(await AuditRunModel.exists({ websiteId: second._id })).toBeNull();
    expect((await WebsiteModel.findById(second._id))?.status).toBe("paused");
    expect(await runs()).toHaveLength(0);
  });

  it("starts nothing for a deactivated account, and asks again later", async () => {
    const { runs, website, userId } = await setUp("pro", {
      nextAuditAt: LONG_AGO,
    });
    await UserModel.updateOne({ _id: userId }, { isActive: false });
    await dispatchDueAudits(1);
    expect(await runs()).toHaveLength(0);
    expect((await website()).nextAuditAt.getTime()).toBeGreaterThan(Date.now());
  });

  it("keeps the distance that the plan asks for", async () => {
    const { request, runs, website, websiteId } = await setUp();
    await executeRun(runOf(await request()).id, 1);
    await WebsiteModel.updateOne({ _id: websiteId }, { nextAuditAt: LONG_AGO });
    await dispatchDueAudits(1);
    expect(await runs()).toHaveLength(1);
    const { nextAuditAt } = await website();
    expect(nextAuditAt.getTime()).toBeGreaterThan(Date.now() + 23 * HOUR_MS);
  });

  it("follows a shorter interval from now on", async () => {
    const { client, websiteId, website } = await setUp("pro", {
      nextAuditAt: new Date(Date.now() + 24 * HOUR_MS),
    });
    await client
      .patch(`/api/v1/websites/${websiteId}`)
      .set("Origin", ORIGIN)
      .send({ auditIntervalMinutes: 60 });
    const { nextAuditAt } = await website();
    expect(nextAuditAt.getTime()).toBeLessThanOrEqual(Date.now() + HOUR_MS);
  });
});

describe("an attempt", () => {
  it("counts once when its job runs twice", async () => {
    const { request } = await setUp();
    const { id } = runOf(await request());
    await Promise.all([executeRun(id, 1), executeRun(id, 1)]);
    await executeRun(id, 1);
    expect(await AuditReportModel.countDocuments({ auditRunId: id })).toBe(1);
    expect(site.requests.filter((path) => path === "/")).toHaveLength(1);
  });

  it("is repeated twice after a temporary failure, with a growing wait", async () => {
    site.serve({ "/": { status: 503 } });
    const { request, client } = await setUp();
    const { id } = runOf(await request());
    const waits: number[] = [];
    for (const attempt of [1, 2]) {
      await executeRun(id, attempt);
      const run = await AuditRunModel.findById(id).orFail();
      expect(run).toMatchObject({ status: "pending", attempts: attempt });
      waits.push((run.dueAt.getTime() - Date.now()) / 60_000);
      expect(await jobsOf(id)).toHaveLength(attempt + 1);
      await makeDue(id);
    }
    expect(waits[0]).toBeGreaterThan(0.9);
    expect(waits[1]).toBeGreaterThan(3.9);

    await executeRun(id, 3);
    const response = await client.get(`/api/v1/audits/${id}`);
    expect((response.body as { data: AuditDetails }).data).toMatchObject({
      status: "failed",
      attempts: 3,
      report: null,
      retryAt: null,
      failureReason: expect.stringContaining("HTTP 503") as string,
    });
  });

  it("is not repeated when that cannot help", async () => {
    site.serve({ "/": { status: 404 } });
    const { request } = await setUp();
    const { id } = runOf(await request());
    await executeRun(id, 1);
    expect(await AuditRunModel.findById(id)).toMatchObject({
      status: "failed",
      attempts: 1,
    });
  });
});

describe("recovery", () => {
  it("gives a lost run to another worker and ignores the first one", async () => {
    const { request } = await setUp();
    const { id } = runOf(await request());
    site.serve({ "/": { body: "<h1>Slow</h1>", delayMs: 1_500 } });
    const slowWorker = executeRun(id, 1);
    await vi.waitFor(() => expect(site.requests).toContain("/"), 10_000);

    await AuditRunModel.updateOne({ _id: id }, { startedAt: ago(HOUR_MS) });
    await recoverRuns();
    expect(await AuditRunModel.findById(id)).toMatchObject({
      status: "pending",
      attempts: 1,
    });
    await slowWorker;
    expect(await AuditReportModel.exists({ auditRunId: id })).toBeNull();

    await executeRun(id, 2);
    expect(await AuditReportModel.countDocuments({ auditRunId: id })).toBe(1);
  });

  it("queues a run that never reached the queue, without doubling its job", async () => {
    const { request } = await setUp();
    const { id } = runOf(await request());
    await mongoose.connection
      .collection("agendaJobs")
      .deleteMany({ "data.runId": id });
    await AuditRunModel.updateOne({ _id: id }, { dueAt: ago(HOUR_MS) });
    await recoverRuns();
    await recoverRuns();
    expect(await jobsOf(id)).toHaveLength(1);
  });
});
