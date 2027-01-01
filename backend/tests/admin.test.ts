import { Types } from "mongoose";
import type request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { getStats, type Stats } from "../src/modules/admin/stats.service.js";
import type {
  AdminUser,
  AdminUserDetails,
} from "../src/modules/admin/user-admin.service.js";
import { AuditRunModel } from "../src/modules/audits/audit-run.model.js";
import { PaymentModel } from "../src/modules/payments/payment.model.js";
import type { PaidPlanId } from "../src/modules/subscriptions/plans.js";
import { SubscriptionModel } from "../src/modules/subscriptions/subscription.model.js";
import { UserModel } from "../src/modules/users/user.model.js";
import { WebsiteModel } from "../src/modules/websites/website.model.js";
import type { Page } from "../src/utils/pagination.js";
import {
  ORIGIN,
  PASSWORD,
  post,
  setPlan,
  signUpWithPlan,
  useDatabase,
} from "./helpers/api.js";

type Client = ReturnType<typeof request.agent>;

useDatabase();

const DAY_MS = 24 * 60 * 60 * 1000;

async function signUpAdmin() {
  const account = await signUpWithPlan();
  await UserModel.updateOne({ _id: account.userId }, { role: "admin" });
  return account;
}

let admin: Awaited<ReturnType<typeof signUpAdmin>>;
beforeEach(async () => {
  admin = await signUpAdmin();
});

const read = async <T>(path: string, client: Client = admin.client) => {
  const response = await client.get(`/api/v1/admin${path}`).expect(200);
  return (response.body as { data: T }).data;
};
const change = (userId: string, body: object, client = admin.client) =>
  client
    .patch(`/api/v1/admin/users/${userId}`)
    .set("Origin", ORIGIN)
    .send(body);
const codeOf = (response: { body: unknown }) =>
  (response.body as { code: string }).code;

const addWebsite = (userId: string, details: object = {}) => {
  const key = `${new Types.ObjectId().toString()}.example.test`;
  return WebsiteModel.create({
    userId,
    name: "Shop",
    url: `https://${key}`,
    urlKey: key,
    auditIntervalMinutes: 60,
    ...details,
  });
};
const addPayment = (userId: string, details: object = {}) =>
  PaymentModel.create({
    userId,
    plan: "pro",
    amount: 999_00,
    currency: "INR",
    status: "paid",
    gatewayOrderId: new Types.ObjectId().toString(),
    gatewayPaymentId: new Types.ObjectId().toString(),
    paidAt: new Date(),
    ...details,
  });

describe("access", () => {
  const paths = (userId: string) => [
    "/stats",
    "/users",
    `/users/${userId}`,
    `/users/${userId}/websites`,
    `/users/${userId}/payments`,
  ];

  it("is refused to visitors and to users, on every address", async () => {
    const { client, userId } = await signUpWithPlan("business");
    for (const path of paths(userId)) {
      const response = await client.get(`/api/v1/admin${path}`);
      expect(response.status).toBe(403);
      expect(codeOf(response)).toBe("FORBIDDEN");
    }
    expect((await change(userId, { role: "admin" }, client)).status).toBe(403);
    expect((await post("/admin/users")).status).toBe(401);
  });

  it("starts and ends at once, without signing in again", async () => {
    const { client, userId } = await signUpWithPlan();
    await change(userId, { role: "admin" }).expect(200);
    await client.get("/api/v1/admin/stats").expect(200);
    await change(userId, { role: "user" }).expect(200);
    await client.get("/api/v1/admin/stats").expect(403);
  });
});

describe("statistics", () => {
  // No other test uses this time, so everything in it was made here.
  const NOW = new Date("2100-03-15T12:00:00Z");
  const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY_MS);

  it("counts new users, paid plans, money and audits", async () => {
    const { userId } = await signUpWithPlan();
    const setPeriodEnd = (owner: string, plan: PaidPlanId, end: Date) =>
      SubscriptionModel.create({
        userId: owner,
        plan,
        currentPeriodStart: daysAgo(40),
        currentPeriodEnd: end,
      });
    await setPeriodEnd(userId, "pro", daysAgo(-1));
    await setPeriodEnd((await signUpWithPlan()).userId, "business", daysAgo(1));
    await UserModel.updateOne(
      { _id: userId },
      { createdAt: daysAgo(2) },
      { timestamps: false, overwriteImmutable: true },
    );

    await addPayment(userId, { paidAt: daysAgo(3) });
    await addPayment(userId, { paidAt: daysAgo(31) });
    const website = await addWebsite(userId);
    const addRun = (createdAt: Date, details: object) =>
      AuditRunModel.create(
        [
          {
            userId,
            websiteId: website._id,
            trigger: "manual",
            dueAt: createdAt,
            createdAt,
            ...details,
          },
        ],
        { timestamps: false },
      );
    await addRun(daysAgo(0), { status: "completed" });
    await addRun(daysAgo(1), { status: "failed", failureReason: "No answer." });
    await addRun(daysAgo(1), { status: "completed" });
    await addRun(daysAgo(20), { status: "completed" });

    const stats = await getStats(NOW);
    expect(stats.users.new).toBe(1);
    expect(stats.plans).toEqual([
      { id: "free", users: stats.users.total - 1 },
      { id: "pro", users: 1 },
      { id: "business", users: 0 },
    ]);
    expect(stats.revenue).toEqual({
      amount: 999_00,
      currency: "INR",
      payments: 1,
    });
    const { days, latestFailures } = stats.audits;
    expect(days).toHaveLength(14);
    expect(days[0]?.date).toBe("2100-03-02");
    expect(days.slice(-2)).toEqual([
      { date: "2100-03-14", completed: 1, failed: 1 },
      { date: "2100-03-15", completed: 1, failed: 0 },
    ]);
    expect(latestFailures).toMatchObject([
      {
        website: { name: "Shop", url: website.url },
        user: { id: userId, name: "Test User" },
        reason: "No answer.",
      },
    ]);
  });

  it("are what the address answers with", async () => {
    const stats = await read<Stats>("/stats");
    expect(stats.users.total).toBeGreaterThan(0);
    expect(stats.websites.active).toBeLessThanOrEqual(stats.websites.total);
  });
});

describe("the list of users", () => {
  const find = async (query: Record<string, string>) =>
    (
      await read<Page<AdminUser>>(
        `/users?${new URLSearchParams({ pageSize: "100", ...query }).toString()}`,
      )
    ).results;
  const idsOf = async (query: Record<string, string>) =>
    (await find(query)).map(({ id }) => id);

  it("shows the plan and the number of websites", async () => {
    const { userId } = await signUpWithPlan("pro");
    await addWebsite(userId);
    await addWebsite(userId);
    const user = (await find({})).find(({ id }) => id === userId);
    expect(user).toEqual({
      id: userId,
      name: "Test User",
      email: expect.any(String) as string,
      role: "user",
      isActive: true,
      createdAt: expect.any(String) as string,
      planId: "pro",
      websiteCount: 2,
    });
  });

  it("finds a part of a name or an email, and takes it literally", async () => {
    const { userId } = await signUpWithPlan();
    await UserModel.updateOne({ _id: userId }, { name: "Zoë (Test) +1" });
    expect(await idsOf({ search: " ZOË (t" })).toEqual([userId]);
    expect(await idsOf({ search: "zoë.(test)" })).toEqual([]);
    const { email } = await UserModel.findById(userId).orFail();
    expect(await idsOf({ search: email.slice(3) })).toEqual([userId]);
  });

  it("filters by plan and status, and ignores unknown values", async () => {
    const pro = await signUpWithPlan("pro");
    const expired = await signUpWithPlan("pro", -1);
    expect(await idsOf({ plan: "pro" })).toContain(pro.userId);
    expect(await idsOf({ plan: "pro" })).not.toContain(expired.userId);
    expect(await idsOf({ plan: "free" })).toContain(expired.userId);
    expect(await idsOf({ plan: "free" })).not.toContain(pro.userId);

    await change(pro.userId, { isActive: false }).expect(200);
    expect(await idsOf({ plan: "pro", status: "deactivated" })).toEqual([
      pro.userId,
    ]);
    expect(await idsOf({ status: "active" })).not.toContain(pro.userId);
    expect(await idsOf({ plan: "gold", status: "x" })).toContain(pro.userId);
  });
});

describe("one user", () => {
  it("shows the account with its websites and payments", async () => {
    const { userId } = await signUpWithPlan("pro");
    await addWebsite(userId);
    await addPayment(userId);
    await addPayment(userId, { paidAt: new Date(0) });

    const user = await read<AdminUserDetails>(`/users/${userId}`);
    expect(user).toMatchObject({
      planId: "pro",
      websiteCount: 1,
      paid: { amount: 2 * 999_00, currency: "INR" },
    });
    expect(user).not.toHaveProperty("passwordHash");
    const websites = await read<Page<unknown>>(`/users/${userId}/websites`);
    const payments = await read<Page<unknown>>(`/users/${userId}/payments`);
    expect([websites.total, payments.total]).toEqual([1, 2]);
  });

  it("answers 404 for an unknown user", async () => {
    const id = new Types.ObjectId().toString();
    await admin.client.get(`/api/v1/admin/users/${id}`).expect(404);
    await admin.client.get("/api/v1/admin/users/nope").expect(404);
    await change(id, { isActive: false }).expect(404);
  });

  it("is signed out when deactivated, and can return afterwards", async () => {
    const { client, userId } = await signUpWithPlan();
    await change(userId, { isActive: false }).expect(200);
    await client.get("/api/v1/users/me").expect(401);
    expect((await post("/auth/refresh", {}, client)).status).toBe(401);
    const { email } = await UserModel.findById(userId).orFail();
    const signIn = () => post("/auth/login", { email, password: PASSWORD });
    expect((await signIn()).status).toBe(401);

    await change(userId, { isActive: true }).expect(200);
    expect((await signIn()).status).toBe(200);
  });

  it("can only be changed in ways that exist", async () => {
    const { userId } = await signUpWithPlan();
    await change(userId, {}).expect(422);
    await change(userId, { role: "owner" }).expect(422);
    await setPlan(userId, "pro");
    await change(userId, { isActive: true, name: "Other" }).expect(200);
    expect((await UserModel.findById(userId).orFail()).name).toBe("Test User");
  });
});

describe("the last admin", () => {
  it("cannot remove their own access", async () => {
    const response = await change(admin.userId, { isActive: false });
    expect(response.status).toBe(409);
    expect(codeOf(response)).toBe("OWN_ACCOUNT");
  });

  it("is left when two admins remove each other at the same moment", async () => {
    const other = await signUpAdmin();
    const responses = await Promise.all([
      change(other.userId, { role: "user" }),
      change(admin.userId, { role: "user" }, other.client),
    ]);
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 403]);
    expect(
      await UserModel.countDocuments({
        _id: { $in: [admin.userId, other.userId] },
        role: "admin",
      }),
    ).toBe(1);
  });
});
