import { Types } from "mongoose";
import type request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicAdminAction } from "../src/modules/admin/admin-action.service.js";
import type { Invitation } from "../src/modules/admin/invitation.service.js";
import type { AdminAudit } from "../src/modules/admin/records.service.js";
import { getStats, type Stats } from "../src/modules/admin/stats.service.js";
import type {
  AdminUser,
  AdminUserDetails,
  UserSession,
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
  uniqueEmail,
  useDatabase,
} from "./helpers/api.js";

type Client = ReturnType<typeof request.agent>;

// No test depends on a website of somebody else.
vi.mock("../src/modules/audits/engine/fetch-resource.js", () => ({
  fetchResource: vi.fn(() => Promise.resolve({ status: 200 })),
}));

useDatabase();

const DAY_MS = 24 * 60 * 60 * 1000;

async function signUpAdmin() {
  const account = await signUpWithPlan();
  await UserModel.updateOne({ _id: account.userId }, { role: "admin" });
  return account;
}

const INVITED = { name: "New Person", role: "admin" };

let admin: Awaited<ReturnType<typeof signUpAdmin>>;
beforeEach(async () => {
  admin = await signUpAdmin();
});

const read = async <T>(path: string, client: Client = admin.client) => {
  const response = await client.get(`/api/v1/admin${path}`).expect(200);
  return (response.body as { data: T }).data;
};
const send = (
  method: "patch" | "post" | "put",
  path: string,
  body: object = {},
  client: Client = admin.client,
) => client[method](`/api/v1/admin${path}`).set("Origin", ORIGIN).send(body);
const change = (userId: string, body: object, client?: Client) =>
  send("patch", `/users/${userId}`, body, client);
const readActivity = async (userId: string) =>
  (
    await read<Page<PublicAdminAction>>(`/activity?userId=${userId}`)
  ).results.map(({ action, detail }) => [action, detail]);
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
    `/users/${userId}/sessions`,
    "/websites",
    "/audits",
    "/payments",
    "/activity",
  ];

  it("is refused to visitors and to users, on every address", async () => {
    const { client, userId } = await signUpWithPlan("business");
    for (const path of paths(userId)) {
      const response = await client.get(`/api/v1/admin${path}`);
      expect(response.status).toBe(403);
      expect(codeOf(response)).toBe("FORBIDDEN");
    }
    const website = await addWebsite(userId);
    const answers = await Promise.all([
      change(userId, { role: "admin" }, client),
      send("put", `/users/${userId}/plan`, { plan: "free" }, client),
      send("post", `/users/${userId}/sign-out`, {}, client),
      send("post", "/users", INVITED, client),
      send("post", `/users/${userId}/invitation`, {}, client),
      send("patch", `/websites/${website.id}`, { status: "paused" }, client),
      send("post", `/websites/${website.id}/audits`, {}, client),
    ]);
    expect(answers.map(({ status }) => status)).toEqual(Array(7).fill(403));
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
    expect(stats.current).toEqual({
      newUsers: 1,
      revenue: 999_00,
      payments: 1,
      completed: 3,
      failed: 1,
    });
    expect(stats.previous).toMatchObject({ payments: 1, completed: 0 });
    expect(stats.plans).toMatchObject([
      { id: "free", users: expect.any(Number) as number },
      { id: "pro", users: 1 },
      { id: "business", users: 0 },
    ]);
    expect(stats.days).toHaveLength(30);
    expect(stats.days[0]?.date).toBe("2100-02-14");
    expect(stats.days.slice(-2)).toMatchObject([
      { date: "2100-03-14", newUsers: 0, completed: 1, failed: 1 },
      { date: "2100-03-15", completed: 1, failed: 0 },
    ]);
    expect(stats.days.at(-4)).toMatchObject({ revenue: 999_00, payments: 1 });
  });

  it("counts the purchases of every plan, but not unpaid orders", async () => {
    const { userId } = await signUpWithPlan();
    const before = await getStats();
    const unpaid = 1_000_000_000_00;
    await addPayment(userId);
    await addPayment(userId);
    await addPayment(userId, { status: "created", amount: unpaid });

    const { plans } = await getStats();
    const sold = (stats: Stats["plans"]) =>
      stats.find(({ id }) => id === "pro");
    const purchases = sold(plans)!.purchases - sold(before.plans)!.purchases;
    const revenue = sold(plans)!.revenue - sold(before.plans)!.revenue;
    // Other test files may sell plans at the same time.
    expect(purchases).toBeGreaterThanOrEqual(2);
    expect(revenue).toBeGreaterThanOrEqual(2 * 999_00);
    expect(revenue).toBeLessThan(unpaid);
    expect(plans[0]).toMatchObject({ id: "free", purchases: 0, revenue: 0 });
  });

  it("are what the address answers with", async () => {
    const stats = await read<Stats>("/stats");
    const { total, active, deactivated, admins } = stats.users;
    expect(active + deactivated).toBe(total);
    expect(admins).toBeGreaterThan(0);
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
      isInvited: false,
      createdAt: expect.any(String) as string,
      planId: "pro",
      websiteCount: 2,
      lastSeenAt: expect.any(String) as string,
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
    expect(await idsOf({ plan: "pro", group: "deactivated" })).toContain(
      pro.userId,
    );
    expect(await idsOf({ group: "active" })).not.toContain(pro.userId);
    expect(await idsOf({ plan: "gold", group: "x", sort: "x" })).toContain(
      pro.userId,
    );
  });
});

describe("the order of users", () => {
  it("can be by name, whatever the case", async () => {
    const mark = new Types.ObjectId().toString();
    for (const name of ["b", "A", "C"]) {
      const { userId } = await signUpWithPlan();
      await UserModel.updateOne({ _id: userId }, { name: `${name} ${mark}` });
    }
    const namesBy = async (sort: string) => {
      const query = new URLSearchParams({ search: mark, sort }).toString();
      const page = await read<Page<AdminUser>>(`/users?${query}`);
      return page.results.map(({ name }) => name[0]).join("");
    };
    expect(await namesBy("name")).toBe("AbC");
    expect(await namesBy("newest")).toBe("CAb");
    expect(await namesBy("oldest")).toBe("bAC");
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

describe("somebody who is invited", () => {
  const invite = async (role: string) => {
    const email = uniqueEmail();
    const response = await send("post", "/users", { ...INVITED, email, role });
    expect(response.status).toBe(201);
    const invitation = (response.body as { data: Invitation }).data;
    return { ...invitation, email };
  };
  const choosePassword = (url: string) =>
    post("/auth/reset-password", {
      token: new URL(url).searchParams.get("token"),
      password: PASSWORD,
    });

  it.each(["user", "admin"])(
    "chooses a password and joins as %s",
    async (role) => {
      const { userId, url, email } = await invite(role);
      const signIn = () => post("/auth/login", { email, password: PASSWORD });
      expect((await signIn()).status).toBe(401);
      expect(await read<AdminUserDetails>(`/users/${userId}`)).toMatchObject({
        role,
        isInvited: true,
      });

      expect((await choosePassword(url)).status).toBe(200);
      expect((await choosePassword(url)).status).toBe(400);
      expect((await signIn()).body).toMatchObject({ data: { role } });
      expect(await read<AdminUserDetails>(`/users/${userId}`)).toMatchObject({
        isInvited: false,
      });
      expect(await readActivity(userId)).toEqual([["user_invited", role]]);
    },
  );

  it("gets a new link only until there is a password", async () => {
    const { userId, url } = await invite("user");
    const path = `/users/${userId}/invitation`;
    const renewed = await send("post", path).expect(201);
    expect((await choosePassword(url)).status).toBe(400);

    const { url: newUrl } = (renewed.body as { data: Invitation }).data;
    expect((await choosePassword(newUrl)).status).toBe(200);
    const late = await send("post", path);
    expect([late.status, codeOf(late)]).toEqual([409, "ALREADY_JOINED"]);
  });

  it("needs an address that is free, a name and a known role", async () => {
    const { email } = await invite("user");
    const taken = await send("post", "/users", { ...INVITED, email });
    expect([taken.status, codeOf(taken)]).toEqual([409, "EMAIL_TAKEN"]);
    const body = { ...INVITED, email: uniqueEmail() };
    await send("post", "/users", { ...body, role: "owner" }).expect(422);
    await send("post", "/users", { ...body, name: " " }).expect(422);
  });
});

describe("an admin", () => {
  it("has every feature, and neither buys nor gets a plan", async () => {
    const own = await admin.client.get("/api/v1/subscriptions/me").expect(200);
    expect(own.body).toMatchObject({
      data: {
        plan: { name: "Admin access", maxWebsites: null },
        currentPeriodEnd: null,
      },
    });
    for (const response of [
      await post("/payments/orders", { plan: "business" }, admin.client),
      await send("put", `/users/${admin.userId}/plan`, { plan: "free" }),
    ]) {
      expect(response.status).toBe(409);
      expect(codeOf(response)).toBe("ADMIN_HAS_NO_PLAN");
    }
  });

  it("is not counted with the customers, and returns to them with the plan", async () => {
    const { userId } = await signUpWithPlan("pro");
    const readPlan = async () =>
      (await read<AdminUserDetails>(`/users/${userId}`)).planId;
    const isListed = async () =>
      (
        await read<Page<AdminUser>>("/users?plan=pro&pageSize=100")
      ).results.some(({ id }) => id === userId);

    await change(userId, { role: "admin" }).expect(200);
    expect([await readPlan(), await isListed()]).toEqual([null, false]);
    await change(userId, { role: "user" }).expect(200);
    expect([await readPlan(), await isListed()]).toEqual(["pro", true]);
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

describe("the plan of a user", () => {
  it("is changed without a payment and ends after the days", async () => {
    const { userId, client } = await signUpWithPlan();
    const path = `/users/${userId}/plan`;
    const response = await send("put", path, { plan: "pro", days: 7 });
    const user = (response.body as { data: AdminUserDetails }).data;
    expect(user).toMatchObject({ planId: "pro", paid: { amount: 0 } });
    const end = new Date(user.currentPeriodEnd ?? 0).getTime();
    expect(Math.round((end - Date.now()) / DAY_MS)).toBe(7);

    await send("put", path, { plan: "free" }).expect(200);
    const own = await client.get("/api/v1/subscriptions/me").expect(200);
    expect(own.body).toMatchObject({ data: { plan: { id: "free" } } });
    expect(await readActivity(userId)).toEqual([
      ["plan_changed", "Free"],
      ["plan_changed", "Pro for 7 days"],
    ]);
  });

  it("needs a known plan and a sensible number of days", async () => {
    const { userId } = await signUpWithPlan();
    for (const body of [
      {},
      { plan: "gold", days: 7 },
      { plan: "pro" },
      { plan: "pro", days: 0 },
      { plan: "pro", days: 366 },
    ]) {
      await send("put", `/users/${userId}/plan`, body).expect(422);
    }
    const unknown = new Types.ObjectId().toString();
    await send("put", `/users/${unknown}/plan`, { plan: "free" }).expect(404);
  });
});

describe("the sessions of a user", () => {
  it("are listed without secrets and ended together", async () => {
    const { client, userId } = await signUpWithPlan();
    const path = `/users/${userId}/sessions`;
    const sessions = await read<UserSession[]>(path);
    expect(sessions).toHaveLength(1);
    expect(Object.keys(sessions[0] ?? {}).sort()).toEqual([
      "lastUsedAt",
      "signedInAt",
      "userAgent",
    ]);

    await send("post", `/users/${userId}/sign-out`).expect(200);
    expect(await read<UserSession[]>(path)).toEqual([]);
    expect((await post("/auth/refresh", {}, client)).status).toBe(401);
    expect(await readActivity(userId)).toEqual([["user_signed_out", null]]);
  });
});

describe("the websites of everybody", () => {
  it("can be found, paused and resumed", async () => {
    const { userId } = await signUpWithPlan("pro");
    const website = await addWebsite(userId, { name: "Lamps (new)" });
    const search = new URLSearchParams({ search: website.urlKey }).toString();
    const find = async (status: string) =>
      (await read<Page<object>>(`/websites?${search}&status=${status}`))
        .results;
    expect(await find("active")).toMatchObject([
      { id: website.id, user: { id: userId, isActive: true } },
    ]);

    const path = `/websites/${website.id}`;
    await send("patch", path, { status: "paused" }).expect(200);
    await send("patch", path, { status: "paused" }).expect(200);
    expect(await find("active")).toEqual([]);
    await send("patch", path, { status: "active" }).expect(200);
    expect(await find("active")).toHaveLength(1);
    expect(await readActivity(userId)).toEqual([
      ["website_resumed", "Lamps (new)"],
      ["website_paused", "Lamps (new)"],
    ]);
    await send("patch", path, { status: "gone" }).expect(422);
  });

  it("keep to the plan of their owner", async () => {
    const { userId } = await signUpWithPlan();
    await addWebsite(userId);
    const second = await addWebsite(userId, { status: "paused" });
    const response = await send("patch", `/websites/${second.id}`, {
      status: "active",
    });
    expect(response.status).toBe(403);
    expect(codeOf(response)).toBe("PLAN_LIMIT_REACHED");
  });

  it("can be audited before the interval of the plan has passed", async () => {
    const { userId } = await signUpWithPlan("pro");
    const website = await addWebsite(userId);
    await AuditRunModel.create({
      userId,
      websiteId: website._id,
      trigger: "scheduled",
      status: "failed",
      dueAt: new Date(),
    });
    const path = `/websites/${website.id}/audits`;
    await send("post", path).expect(202);
    const again = await send("post", path);
    expect([again.status, codeOf(again)]).toEqual([409, "AUDIT_RUNNING"]);

    const waiting = await read<Page<AdminAudit>>(
      "/audits?status=pending&pageSize=100",
    );
    const own = waiting.results.find(({ user }) => user.id === userId);
    expect(own).toMatchObject({ trigger: "manual", website: { name: "Shop" } });
    expect((await read<Page<AdminAudit>>("/audits?status=")).total).not.toBe(0);
    expect((await read<Page<object>>("/activity?userId=")).total).not.toBe(0);
    expect(await readActivity(userId)).toEqual([["audit_started", "Shop"]]);
  });

  it("are left alone while the account is deactivated", async () => {
    const { userId } = await signUpWithPlan();
    const website = await addWebsite(userId);
    await change(userId, { isActive: false }).expect(200);
    for (const response of [
      await send("patch", `/websites/${website.id}`, { status: "paused" }),
      await send("post", `/websites/${website.id}/audits`),
    ]) {
      expect(response.status).toBe(409);
      expect(codeOf(response)).toBe("ACCOUNT_DEACTIVATED");
    }
  });
});

describe("payments and activity", () => {
  it("lists the payments of everybody by status and plan", async () => {
    const { userId } = await signUpWithPlan();
    await addPayment(userId, { plan: "business" });
    const find = async (query: string) =>
      (
        await read<Page<{ user: { id: string } }>>(
          `/payments?pageSize=100&${query}`,
        )
      ).results.some(({ user }) => user.id === userId);
    expect(await find("status=paid&plan=business")).toBe(true);
    expect(await find("status=paid&plan=pro")).toBe(false);
    expect(await find("status=cancelled")).toBe(false);
    // Nothing chosen, and something that does not exist.
    expect(await find("status=&plan=x")).toBe(true);
  });

  it("records changes of access with the admin, and only real ones", async () => {
    const { userId } = await signUpWithPlan();
    await change(userId, { isActive: true, role: "user" }).expect(200);
    expect(await readActivity(userId)).toEqual([]);
    await change(userId, { isActive: false, role: "admin" }).expect(200);
    const { results } = await read<Page<PublicAdminAction>>(
      `/activity?userId=${userId}`,
    );
    expect(results.map(({ action }) => action).sort()).toEqual([
      "admin_added",
      "user_deactivated",
    ]);
    expect(results[0]?.admin.id).toBe(admin.userId);
    expect((await change(admin.userId, { role: "user" })).status).toBe(409);
    expect(await readActivity(admin.userId)).toEqual([]);
  });
});
